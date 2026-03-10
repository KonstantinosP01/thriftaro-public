import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, ArrowUpRight, ArrowDownLeft, Clock } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Wallet() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [wallet, setWallet] = useState<any>(null);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [withdrawOpen, setWithdrawOpen] = useState(false);

    // Form State
    const [iban, setIban] = useState("");
    const [holderName, setHolderName] = useState("");

    const fetchWalletData = async () => {
        if (!user) return;
        try {
            setLoading(true);
            // 1. Get Wallet
            const { data: walletData, error: walletError } = await supabase
                .from("wallets")
                .select("*")
                .eq("user_id", user.id)
                .single();

            if (walletError && walletError.code !== 'PGRST116') throw walletError;
            setWallet(walletData || { pending_balance: 0, available_balance: 0 });

            // 2. Get Transactions
            const { data: txnData, error: txnError } = await supabase
                .from("wallet_transactions")
                .select("*")
                .eq("wallet_id", user.id)
                .order("created_at", { ascending: false });

            if (txnError) throw txnError;
            setTransactions(txnData || []);

        } catch (error: any) {
            console.error("Error fetching wallet:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWalletData();
    }, [user]);

    const handleWithdraw = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!wallet || wallet.available_balance <= 0) {
            toast({ title: "Insufficient funds", description: "You have no available balance to withdraw.", variant: "destructive" });
            return;
        }

        setIsWithdrawing(true);
        try {
            const { data, error } = await supabase.functions.invoke('wallet-payout', {
                body: {
                    iban: iban,
                    account_holder_name: holderName,
                    amount: wallet.available_balance // Withdraw full amount for MVP
                }
            });

            if (error) throw error;
            if (data.error) throw new Error(data.error);

            toast({
                title: "Withdrawal Successful",
                description: `Funds has been sent to ${iban}.`,
            });
            setWithdrawOpen(false);
            fetchWalletData(); // Refresh UI

        } catch (error: any) {
            console.error("Withdrawal error:", error);
            toast({
                title: "Withdrawal Failed",
                description: error.message || "Something went wrong.",
                variant: "destructive",
            });
        } finally {
            setIsWithdrawing(false);
        }
    };

    if (loading) {
        return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="container max-w-4xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold mb-8">My Wallet</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* Pending Card */}
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Pending Balance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">€{wallet?.pending_balance?.toFixed(2) || "0.00"}</div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Clears 48h after delivery
                        </p>
                    </CardContent>
                </Card>

                {/* Available Card */}
                <Card className="border-primary/20 bg-primary/5">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Available to Withdraw</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex justify-between items-end">
                            <div className="text-2xl font-bold text-primary">€{wallet?.available_balance?.toFixed(2) || "0.00"}</div>

                            <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
                                <DialogTrigger asChild>
                                    <Button disabled={!wallet || wallet.available_balance <= 0}>
                                        Withdraw Funds
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Withdraw Funds</DialogTitle>
                                        <DialogDescription>
                                            Enter your bank details to receive your earnings.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <form onSubmit={handleWithdraw} className="space-y-4 mt-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="name">Account Holder Name</Label>
                                            <Input
                                                id="name"
                                                placeholder="John Doe"
                                                value={holderName}
                                                onChange={(e) => setHolderName(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="iban">IBAN</Label>
                                            <Input
                                                id="iban"
                                                placeholder="CY..."
                                                value={iban}
                                                onChange={(e) => setIban(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="pt-4 flex justify-end">
                                            <Button type="submit" disabled={isWithdrawing}>
                                                {isWithdrawing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                Confirm Withdrawal
                                            </Button>
                                        </div>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <h2 className="text-xl font-semibold mb-4">Transaction History</h2>
            <div className="space-y-4">
                {transactions.length === 0 ? (
                    <p className="text-muted-foreground">No transactions yet.</p>
                ) : (
                    transactions.map((txn) => (
                        <Card key={txn.id}>
                            <CardContent className="p-4 flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2 rounded-full ${txn.type === 'deposit' || txn.type === 'release' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                        {txn.type === 'payout' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <p className="font-medium capitalize">{txn.type.replace('_', ' ')}</p>
                                        <p className="text-sm text-muted-foreground">{txn.description}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className={`font-bold ${txn.amount > 0 ? 'text-green-600' : 'text-black'}`}>
                                        {txn.amount > 0 ? '+' : ''}€{Math.abs(txn.amount).toFixed(2)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {new Date(txn.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
