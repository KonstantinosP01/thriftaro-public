import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import Stripe from 'https://esm.sh/stripe@14.10.0?target=deno'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders })
    }

    try {
        const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') || '', {
            apiVersion: '2023-10-16',
        })

        const { productId, productTitle, productImage, itemPrice, protectionFee, shippingCost, lockerId, lockerName, lockerAddress, buyerId, sellerId } = await req.json()

        const total = itemPrice + protectionFee + shippingCost

        // Create Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'eur',
                        product_data: {
                            name: productTitle,
                            images: productImage ? [productImage] : [],
                        },
                        unit_amount: Math.round(itemPrice * 100), // Convert to cents
                    },
                    quantity: 1,
                },
                {
                    price_data: {
                        currency: 'eur',
                        product_data: {
                            name: 'Buyer Protection Fee',
                        },
                        unit_amount: Math.round(protectionFee * 100),
                    },
                    quantity: 1,
                },
                {
                    price_data: {
                        currency: 'eur',
                        product_data: {
                            name: 'Shipping (Box Now)',
                        },
                        unit_amount: Math.round(shippingCost * 100),
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${req.headers.get('origin')}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${req.headers.get('origin')}/checkout/cancel`,
            metadata: {
                productId,
                buyerId,
                sellerId,
                lockerId,
                lockerName,
                lockerAddress,
                itemPrice: itemPrice.toString(),
                protectionFee: protectionFee.toString(),
                shippingCost: shippingCost.toString(),
                totalAmount: total.toString(),
            },
        })

        return new Response(
            JSON.stringify({ sessionId: session.id, url: session.url }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200,
            }
        )
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400,
            }
        )
    }
})
