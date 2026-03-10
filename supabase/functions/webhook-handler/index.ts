import { serve } from "std/http/server.ts"
import { createClient } from '@supabase/supabase-js'
import Stripe from 'stripe'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') as string, {
    apiVersion: '2023-10-16',
    httpClient: Stripe.createFetchHttpClient(),
})

const cryptoProvider = Stripe.createSubtleCryptoProvider();

serve(async (req) => {
    const signature = req.headers.get('Stripe-Signature')

    // verify signature
    const body = await req.text()
    let event;
    try {
        event = await stripe.webhooks.constructEventAsync(
            body,
            signature!,
            Deno.env.get('STRIPE_WEBHOOK_SECRET')!,
            undefined,
            cryptoProvider
        )
    } catch (err) {
        console.error(`Webhook signature verification failed.`, err.message)
        return new Response(err.message, { status: 400 })
    }

    const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        // Must use Service Role to update wallets without user auth
    )

    try {
        switch (event.type) {
            case 'payment_intent.succeeded': {
                const paymentIntent = event.data.object
                const orderId = paymentIntent.metadata.order_id

                if (!orderId) {
                    console.warn('PaymentIntent missing order_id metadata')
                    break
                }

                console.log(`Processing successful payment for Order ${orderId}`)

                // 1. Get Order details to calculate split
                const { data: order, error: orderError } = await supabaseClient
                    .from('orders')
                    .select('*')
                    .eq('id', orderId)
                    .single()

                if (orderError || !order) {
                    console.error('Order not found', orderError)
                    break
                }

                // 2. Calculate what the seller gets
                // Formula: Seller Gets = Item Price - Commission (if any)
                // Fees (Protection, Shipping) are already kept by Platform (Buyer paid them on top).
                // NOTE: In the 'orders' table we have 'item_price'. 
                // If we charge a commission on the item price, deduct it here.
                // For now, let's assume Seller gets 100% of Item Price.
                const sellerAmount = order.item_price

                // 3. Credit Seller's Pending Wallet
                // We use RPC or raw update. 
                // Ideally an atomic increment.
                // "pending_balance = pending_balance + sellerAmount"

                // Fetch current wallet to be safe (no atomic increment in simple JS update)
                const { data: wallet } = await supabaseClient
                    .from('wallets')
                    .select('*')
                    .eq('user_id', order.seller_id)
                    .single()

                if (wallet) {
                    await supabaseClient
                        .from('wallets')
                        .update({
                            pending_balance: (wallet.pending_balance || 0) + sellerAmount,
                            updated_at: new Date()
                        })
                        .eq('user_id', order.seller_id)

                    // 4. Record Transaction
                    await supabaseClient.from('wallet_transactions').insert({
                        wallet_id: order.seller_id,
                        amount: sellerAmount,
                        type: 'deposit',
                        status: 'pending_clearance', // Waiting for 48h delivery
                        reference_id: order.id,
                        description: `Sale of Item (Order #${order.id.slice(0, 8)})`
                    })

                    console.log(`Credited ${sellerAmount} to seller ${order.seller_id} pending balance`)
                } else {
                    console.error(`Wallet not found for seller ${order.seller_id}`)
                }

                // 5. Update Order Status
                await supabaseClient
                    .from('orders')
                    .update({ status: 'paid', payment_intent_id: paymentIntent.id })
                    .eq('id', orderId)

                break
            }
            default:
                console.log(`Unhandled event type ${event.type}`)
        }

        return new Response(JSON.stringify({ received: true }), {
            headers: { 'Content-Type': 'application/json' },
        })

    } catch (err) {
        console.error(err)
        return new Response(
            JSON.stringify({ error: err.message }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
    }
})
