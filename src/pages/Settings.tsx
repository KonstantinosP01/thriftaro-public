import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Upload, User as UserIcon, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const Settings = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [bio, setBio] = useState('');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

    // Redirect if not logged in
    useEffect(() => {
        if (!user) {
            navigate('/auth');
        }
    }, [user, navigate]);

    // Fetch Profile Data
    const { data: profile, isLoading } = useQuery({
        queryKey: ['profile', user?.id],
        queryFn: async () => {
            if (!user?.id) return null;
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();
            if (error) throw error;
            return data;
        },
        enabled: !!user?.id,
    });

    // Set form values when profile loads
    useEffect(() => {
        if (profile) {
            setFullName(profile.full_name || '');
            setUsername(profile.username || '');
            setBio(profile.bio || '');
            setAvatarPreview(profile.avatar_url || null);
        }
    }, [profile]);

    // Handle avatar file selection
    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Update Profile Mutation
    const updateProfileMutation = useMutation({
        mutationFn: async () => {
            if (!user?.id) throw new Error('No user');

            let avatarUrl = profile?.avatar_url;

            // Upload avatar if changed
            if (avatarFile) {
                const fileExt = avatarFile.name.split('.').pop();
                const fileName = `${user.id}/avatar.${fileExt}`;

                const { error: uploadError } = await supabase.storage
                    .from('avatars')
                    .upload(fileName, avatarFile, { upsert: true });

                if (uploadError) throw uploadError;

                const { data: urlData } = supabase.storage
                    .from('avatars')
                    .getPublicUrl(fileName);

                avatarUrl = urlData.publicUrl;
            }

            // Update profile
            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: fullName,
                    username: username,
                    bio: bio,
                    avatar_url: avatarUrl,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', user.id);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
            toast({
                title: 'Profile updated',
                description: 'Your changes have been saved successfully.',
            });
        },
        onError: (error: any) => {
            toast({
                title: 'Error',
                description: error.message || 'Failed to update profile',
                variant: 'destructive',
            });
        },
    });

    // Delete Account Handler
    const handleDeleteAccount = async () => {
        if (!user?.id) return;

        const confirmed = window.confirm(
            'Are you sure you want to delete your account? This will permanently delete all your data including products, and cannot be undone.'
        );

        if (!confirmed) return;

        try {
            // Call the RPC function to delete account
            const { error } = await supabase.rpc('delete_user_account', {
                user_id: user.id
            });

            if (error) throw error;

            // Sign out
            await supabase.auth.signOut();

            toast({
                title: 'Account deleted',
                description: 'Your account has been permanently deleted.',
            });

            navigate('/');
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete account',
                variant: 'destructive',
            });
        }
    };

    if (!user || isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="bg-background min-h-screen">
            <div className="container mx-auto px-4 py-6 max-w-3xl">
                {/* Header */}
                <div className="mb-6">
                    <Button
                        variant="ghost"
                        className="mb-4 -ml-2"
                        onClick={() => navigate('/profile')}
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Profile
                    </Button>
                    <h1 className="text-3xl font-bold">Settings</h1>
                    <p className="text-muted-foreground mt-1">Manage your account settings and profile</p>
                </div>

                {/* Settings Form */}
                <div className="space-y-6">
                    {/* Profile Picture Section */}
                    <div className="bg-card rounded-lg border p-6">
                        <h2 className="text-lg font-semibold mb-4">Profile Picture</h2>
                        <div className="flex items-center gap-6">
                            <div className="w-24 h-24 rounded-full bg-muted overflow-hidden border-2 border-border flex-shrink-0">
                                {avatarPreview ? (
                                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary text-3xl font-bold">
                                        {username?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1">
                                <Input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarChange}
                                    className="hidden"
                                    id="avatar-upload"
                                />
                                <label htmlFor="avatar-upload">
                                    <Button variant="outline" className="gap-2" asChild>
                                        <span>
                                            <Upload className="w-4 h-4" />
                                            Upload new picture
                                        </span>
                                    </Button>
                                </label>
                                <p className="text-sm text-muted-foreground mt-2">
                                    JPG, PNG or GIF. Max size 2MB.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Profile Information Section */}
                    <div className="bg-card rounded-lg border p-6">
                        <h2 className="text-lg font-semibold mb-4">Profile Information</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium mb-2 block">Full Name</label>
                                <Input
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Enter your full name"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium mb-2 block">Username</label>
                                <Input
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Enter your username"
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    This is how other users will see you
                                </p>
                            </div>
                            <div>
                                <label className="text-sm font-medium mb-2 block">Bio</label>
                                <Textarea
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    placeholder="Tell us about yourself..."
                                    rows={4}
                                    className="resize-none"
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Brief description for your profile. Max 500 characters.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Account Information Section */}
                    <div className="bg-card rounded-lg border p-6">
                        <h2 className="text-lg font-semibold mb-4">Account Information</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium mb-2 block">Email</label>
                                <Input
                                    value={user.email || ''}
                                    disabled
                                    className="bg-muted"
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Your email address is verified
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Delete Account Section */}
                    <div className="bg-card rounded-lg border p-6">
                        <h2 className="text-lg font-semibold mb-4 text-destructive">Delete Account</h2>
                        <p className="text-sm text-muted-foreground mb-4">
                            Permanently delete your account and all associated data. This action cannot be undone.
                        </p>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteAccount}
                        >
                            Delete Account
                        </Button>
                    </div>

                    {/* Save Button */}
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="outline"
                            onClick={() => navigate('/profile')}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => updateProfileMutation.mutate()}
                            disabled={updateProfileMutation.isPending}
                        >
                            {updateProfileMutation.isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                'Save Changes'
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
