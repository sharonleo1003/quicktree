import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Loader2, X, Star, Utensils, ExternalLink } from 'lucide-react';
import { Recommendation, getSmartRecommendations } from '../services/aiAssistant';
import { Restaurant } from '../constants';

interface SmartAssistantProps {
  location: string;
  restaurants: Restaurant[];
}

export default function SmartAssistant({ location, restaurants }: SmartAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);

  const handleGetRecommendations = async () => {
    setLoading(true);
    setIsOpen(true);
    try {
      const result = await getSmartRecommendations(location, restaurants);
      setRecommendations(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleGetRecommendations}
        className="fixed bottom-24 right-6 z-40 bg-brand-primary text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-all flex items-center gap-2 group"
      >
        <Sparkles className="group-hover:animate-pulse" size={24} />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 font-bold">
          AI Recommendations
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-brand-primary text-white">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-xl">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Smart Assistant</h2>
                    <p className="text-xs text-white/80">AI-powered recommendations for you</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <Loader2 className="animate-spin text-brand-primary" size={48} />
                    <p className="text-slate-500 font-medium animate-pulse">Analyzing nearby restaurants...</p>
                  </div>
                ) : recommendations.length > 0 ? (
                  <div className="space-y-6">
                    {recommendations.map((rec, idx) => (
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        key={rec.name}
                        className="bg-slate-50 p-6 rounded-2xl border border-slate-100 hover:border-brand-primary/30 transition-all group"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-brand-primary shadow-sm group-hover:scale-110 transition-transform">
                              <Utensils size={24} />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-slate-900">{rec.name}</h3>
                              <span className="text-xs font-bold px-2 py-0.5 bg-brand-primary/10 text-brand-primary rounded-full uppercase tracking-wider">
                                {rec.price_level}
                              </span>
                            </div>
                          </div>
                          {rec.menu_link && (
                            <a
                              href={rec.menu_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-400 hover:text-brand-primary transition-colors"
                            >
                              <ExternalLink size={20} />
                            </a>
                          )}
                        </div>

                        <p className="text-slate-600 text-sm mb-4 leading-relaxed">
                          {rec.reason}
                        </p>

                        <div className="space-y-2">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Must Try</p>
                          <div className="flex flex-wrap gap-2">
                            {rec.must_try.map((item) => (
                              <span
                                key={item}
                                className="text-xs font-medium bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-slate-700 shadow-sm"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="text-slate-400">No recommendations found.</p>
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                  Powered by Gemini AI • Quick Tree Assistant
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
