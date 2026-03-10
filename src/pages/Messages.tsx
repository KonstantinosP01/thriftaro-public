import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Send, ArrowLeft, MessageCircle } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDistanceToNow } from 'date-fns';
import CategoryFilterBar from "@/components/CategoryFilterBar";

interface Conversation {
    id: string;
    product_id: string;
    buyer_id: string;
    seller_id: string;
    updated_at: string;
    product_title: string;
    product_image: string;
    product_price: number;
    last_message: string;
    last_message_time: string;
    unread_count: number;
    other_user_name: string;
    other_user_avatar: string;
}

interface Message {
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string;
    read: boolean;
    created_at: string;
}

const Messages = () => {
    const navigate = useNavigate();
    const { user, isLoading: authLoading } = useAuth();
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
    const [newMessage, setNewMessage] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);

    // Protect route
    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/auth?redirect=/messages');
        }
    }, [user, authLoading, navigate]);

    // Fetch conversations
    const { data: conversations, isLoading: conversationsLoading } = useQuery({
        queryKey: ['conversations', user?.id],
        queryFn: async () => {
            if (!user) return [];

            const { data, error } = await supabase
                .from('conversation_summaries')
                .select('*')
                .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
                .order('updated_at', { ascending: false });

            if (error) throw error;

            // Fetch other user's profile info
            const conversationsWithProfiles = await Promise.all(
                (data || []).map(async (conv) => {
                    const otherUserId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('username, avatar_url')
                        .eq('id', otherUserId)
                        .single();

                    return {
                        ...conv,
                        other_user_name: profile?.username || 'User',
                        other_user_avatar: profile?.avatar_url || '',
                    };
                })
            );

            return conversationsWithProfiles as Conversation[];
        },
        enabled: !!user,
    });

    // Fetch messages for selected conversation
    useEffect(() => {
        if (!selectedConversationId) return;

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .eq('conversation_id', selectedConversationId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('Error fetching messages:', error);
                return;
            }

            setMessages(data || []);

            // Mark messages as read
            await supabase
                .from('messages')
                .update({ read: true })
                .eq('conversation_id', selectedConversationId)
                .neq('sender_id', user?.id);
        };

        fetchMessages();

        // Subscribe to new messages
        const channel = supabase
            .channel(`messages:${selectedConversationId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `conversation_id=eq.${selectedConversationId}`,
                },
                (payload) => {
                    setMessages((prev) => [...prev, payload.new as Message]);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [selectedConversationId, user?.id]);

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !selectedConversationId || !user) return;

        const { error } = await supabase.from('messages').insert({
            conversation_id: selectedConversationId,
            sender_id: user.id,
            content: newMessage.trim(),
        });

        if (error) {
            console.error('Error sending message:', error);
            return;
        }

        setNewMessage('');
    };

    const selectedConversation = conversations?.find((c) => c.id === selectedConversationId);

    if (authLoading || conversationsLoading) {
        return (
            <div className="flex bg-background items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header />
            <CategoryFilterBar />
            <main className="flex-1 container mx-auto px-4 py-6">
                <h1 className="text-2xl font-bold mb-6">Messages</h1>

                <div className="grid md:grid-cols-[350px_1fr] gap-4 h-[calc(100vh-200px)]">
                    {/* Conversation List */}
                    <div className={`bg-card border rounded-lg overflow-hidden ${selectedConversationId ? 'hidden md:block' : ''}`}>
                        <ScrollArea className="h-full">
                            {conversations && conversations.length > 0 ? (
                                <div className="divide-y">
                                    {conversations.map((conv) => (
                                        <button
                                            key={conv.id}
                                            onClick={() => setSelectedConversationId(conv.id)}
                                            className={`w-full p-4 text-left hover:bg-muted transition-colors ${selectedConversationId === conv.id ? 'bg-muted' : ''
                                                }`}
                                        >
                                            <div className="flex gap-3">
                                                <Avatar className="w-12 h-12 shrink-0">
                                                    <AvatarImage src={conv.other_user_avatar} />
                                                    <AvatarFallback>{conv.other_user_name[0]?.toUpperCase()}</AvatarFallback>
                                                </Avatar>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <p className="font-semibold truncate">{conv.other_user_name}</p>
                                                        {conv.unread_count > 0 && (
                                                            <span className="ml-2 px-2 py-0.5 text-xs bg-primary text-primary-foreground rounded-full">
                                                                {conv.unread_count}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-muted-foreground truncate">{conv.product_title}</p>
                                                    <p className="text-xs text-muted-foreground truncate mt-1">
                                                        {conv.last_message || 'No messages yet'}
                                                    </p>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                                    <MessageCircle className="w-16 h-16 text-muted-foreground mb-4" />
                                    <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
                                    <p className="text-muted-foreground text-sm">
                                        Start a conversation with a seller to see your messages here
                                    </p>
                                </div>
                            )}
                        </ScrollArea>
                    </div>

                    {/* Chat Interface */}
                    <div className={`bg-card border rounded-lg flex flex-col ${!selectedConversationId ? 'hidden md:flex' : ''}`}>
                        {selectedConversation ? (
                            <>
                                {/* Chat Header */}
                                <div className="p-4 border-b flex items-center gap-3">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="md:hidden"
                                        onClick={() => setSelectedConversationId(null)}
                                    >
                                        <ArrowLeft className="w-4 h-4" />
                                    </Button>
                                    <img
                                        src={selectedConversation.product_image}
                                        alt={selectedConversation.product_title}
                                        className="w-12 h-12 rounded object-cover"
                                    />
                                    <div className="flex-1">
                                        <h3 className="font-semibold">{selectedConversation.other_user_name}</h3>
                                        <p className="text-sm text-muted-foreground truncate">
                                            {selectedConversation.product_title} • €{selectedConversation.product_price}
                                        </p>
                                    </div>
                                </div>

                                {/* Messages */}
                                <ScrollArea className="flex-1 p-4">
                                    <div className="space-y-4">
                                        {messages.map((msg) => {
                                            const isMine = msg.sender_id === user?.id;
                                            return (
                                                <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                                    <div
                                                        className={`max-w-[70%] rounded-lg px-4 py-2 ${isMine
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted text-foreground'
                                                            }`}
                                                    >
                                                        <p className="text-sm">{msg.content}</p>
                                                        <p className="text-xs opacity-70 mt-1">
                                                            {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </ScrollArea>

                                {/* Message Input */}
                                <div className="p-4 border-t">
                                    <div className="flex gap-2">
                                        <Input
                                            value={newMessage}
                                            onChange={(e) => setNewMessage(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                            placeholder="Type a message..."
                                            className="flex-1"
                                        />
                                        <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                                            <Send className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center text-muted-foreground">
                                    <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                                    <p>Select a conversation to start messaging</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default Messages;
