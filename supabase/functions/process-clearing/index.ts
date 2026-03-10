import { serve } from "std/http/server.ts"
import { createClient } from '@supabase/supabase-js'

serve(async (req) => {
    // Check for Authorization (Service Role only)
    // In Supabase standard scheduled functions, they are invoked with service role usually?
    // Or we check a secret shared key. 
    // For now, checks Authorization header or assumes internal invocation.

    const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    try {
        // 1. Find eligible orders
        // delivered_at needs to be older than 48 hours ago
        const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()

        const { data: eligibleOrders, error: fetchError } = await supabaseClient
            .from('orders')
            .select('*')
            .eq('status', 'delivered')
            .lt('delivered_at', fortyEightHoursAgo)
            .limit(100) // Batch processing to avoid timeouts

        if (fetchError) throw fetchError

        console.log(`Found ${eligibleOrders.length} orders to clear.`)

        const results = []

        // 2. Process each order
        for (const order of eligibleOrders) {
            // Calculate amount (Assuming same logic as webhook: Item Price)
            const amount = order.item_price

            // Transaction: Move Pending -> Available
            // We use the same 'wallets' table

            // A. Get Wallet
            const { data: wallet } = await supabaseClient
                .from('wallets')
                .select('*')
                .eq('user_id', order.seller_id)
                .single()

            if (!wallet) {
                console.error(`Wallet not found for seller ${order.seller_id}`)
                continue
            }

            // B. Update Wallet
            const { error: updateError } = await supabaseClient
                .from('wallets')
                .update({
                    pending_balance: (wallet.pending_balance || 0) - amount,
                    available_balance: (wallet.available_balance || 0) + amount,
                    updated_at: new Date()
                })
                .eq('user_id', order.seller_id)

            if (updateError) {
                console.error(`Failed to update wallet for order ${order.id}`, updateError)
                continue
            }

            // C. Record Transaction
            await supabaseClient.from('wallet_transactions').insert({
                wallet_id: order.seller_id,
                amount: amount,
                type: 'release',
                reference_id: order.id,
                description: `Funds released for Order #${order.id.slice(0, 8)}`,
                status: 'completed'
            })

            // D. Mark Order as Completed
            await supabaseClient
                .from('orders')
                .update({ status: 'completed' })
                .eq('id', order.id)

            results.push(order.id)
        }

        return new Response(
            JSON.stringify({ processed: results.length, order_ids: results }),
            { headers: { 'Content-Type': 'application/json' } }
        )

    } catch (error) {
        console.error(error)
        return new Response(
            JSON.stringify({ error: error.message }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
    }
})
