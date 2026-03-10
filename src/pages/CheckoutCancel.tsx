import { useNavigate } from 'react-router-dom';
import { XCircle, ArrowLeft, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

const CheckoutCancel = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-b from-orange-50 to-background dark:from-orange-950/20 py-16">
            <div className="container max-w-2xl mx-auto px-4">
                <div className="bg-card rounded-2xl border shadow-lg p-8 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                        <XCircle className="w-12 h-12 text-orange-600 dark:text-orange-400" />
                    </div>

                    <h1 className="text-3xl font-bold mb-2">Payment Cancelled</h1>
                    <p className="text-lg text-muted-foreground mb-8">
                        Your payment was not completed. No charges have been made to your account.
                    </p>

                    <div className="bg-muted/30 rounded-lg p-6 mb-8">
                        <h3 className="font-semibold mb-2">What happened?</h3>
                        <p className="text-sm text-muted-foreground">
                            You closed the payment window or clicked the back button before completing your purchase.
                            If you experienced any issues, please try again or contact our support team.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button onClick={() => navigate(-1)} variant="default" size="lg">
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Return to Checkout
                        </Button>
                        <Button onClick={() => navigate('/')} variant="outline" size="lg">
                            <Home className="w-4 h-4 mr-2" />
                            Go Home
                        </Button>
                    </div>

                    <p className="text-xs text-muted-foreground mt-8">
                        Need help? Contact us at support@cypru sclosetswap.com
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CheckoutCancel;
