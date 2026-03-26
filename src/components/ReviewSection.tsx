import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Star, MessageSquare, Send, User, Clock, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { User as SupabaseUser } from '@supabase/supabase-js';

interface ReviewSectionProps {
  restaurantId: string;
}

interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export default function ReviewSection({ restaurantId }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [user, setUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    const fetchReviews = async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('restaurantId', restaurantId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error(error);
      } else {
        setReviews(data || []);
      }
      setFetching(false);
    };

    fetchReviews();

    // Set up real-time listener if needed
    const channel = supabase
      .channel('reviews-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews', filter: `restaurantId=eq.${restaurantId}` }, () => {
        fetchReviews();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [restaurantId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Please login to leave a review');
    if (!comment.trim()) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('reviews').insert({
        restaurantId,
        userId: user.id,
        userName: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Anonymous User',
        rating,
        comment,
      });
      if (error) throw error;
      setComment('');
      setRating(5);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-900">Customer Reviews</h3>
          <div className="flex items-center gap-2 bg-yellow-50 px-3 py-1 rounded-full">
            <Star size={18} className="text-yellow-400 fill-yellow-400" />
            <span className="font-bold text-yellow-700">{averageRating}</span>
            <span className="text-slate-400 text-sm">({reviews.length})</span>
          </div>
        </div>

        {user ? (
          <form onSubmit={handleSubmit} className="space-y-4 mb-8 p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-bold text-slate-700">Your Rating:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="transition-transform hover:scale-110"
                  >
                    <Star 
                      size={20} 
                      className={s <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300'} 
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this hotel..."
              className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all resize-none h-24"
            />
            <button
              type="submit"
              disabled={loading || !comment.trim()}
              className="w-full py-3 bg-brand-primary text-white font-bold rounded-xl hover:bg-green-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" /> : <><Send size={18} /> Post Review</>}
            </button>
          </form>
        ) : (
          <div className="mb-8 p-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center">
            <p className="text-slate-500 mb-2">Want to share your thoughts?</p>
            <p className="text-sm font-bold text-brand-primary">Please log in to leave a review.</p>
          </div>
        )}

        <div className="space-y-6">
          {fetching ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-brand-primary" /></div>
          ) : reviews.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No reviews yet. Be the first!</p>
          ) : (
            reviews.map((review) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={review.id} 
                className="border-b border-slate-100 pb-6 last:border-0"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                      <User size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{review.userName}</h4>
                      <div className="flex gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={12} 
                            className={i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-200'} 
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-slate-600 text-sm leading-relaxed">{review.comment}</p>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
