import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CreditCard, Smartphone, QrCode, CheckCircle2, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (method: string) => void;
  amount: number;
  orderId?: string;
}

type PaymentMethod = 'gpay' | 'phonepe' | 'upi_qr' | 'card';

export default function PaymentModal({ isOpen, onClose, onSuccess, amount, orderId }: PaymentModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('upi_qr');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Generate a mock UPI URI for the QR code
  // Format: upi://pay?pa=merchant@upi&pn=QuickTree&am=AMOUNT&cu=INR&tn=Order_ID
  const upiUri = `upi://pay?pa=quicktree@upi&pn=QuickTree%20Delivery&am=${amount.toFixed(2)}&cu=INR&tn=Order_${orderId || 'New'}`;

  const handlePayment = () => {
    setIsProcessing(true);
    // Simulate payment processing
    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);
      setTimeout(() => {
        onSuccess(selectedMethod);
        onClose();
        // Reset state for next time
        setTimeout(() => setIsSuccess(false), 500);
      }, 2000);
    }, 2500);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }} 
          onClick={onClose}
          className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
        />
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
        >
          {isSuccess ? (
            <div className="p-12 text-center flex flex-col items-center">
              <motion.div 
                initial={{ scale: 0 }} 
                animate={{ scale: 1 }} 
                className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6"
              >
                <CheckCircle2 size={48} />
              </motion.div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h2>
              <p className="text-slate-500">Your order is being processed by the restaurant.</p>
            </div>
          ) : (
            <>
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Secure Checkout</h2>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <ShieldCheck size={12} className="text-green-500" /> 
                    PCI-DSS Compliant Payment
                  </p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="p-6">
                <div className="mb-6 p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/10 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Amount to Pay</span>
                  <span className="text-2xl font-bold text-brand-primary">₹{amount.toFixed(2)}</span>
                </div>

                <div className="space-y-3 mb-8">
                  <p className="text-sm font-bold text-slate-900 mb-2">Select Payment Method</p>
                  
                  <button 
                    onClick={() => setSelectedMethod('upi_qr')}
                    className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 ${
                      selectedMethod === 'upi_qr' ? 'border-brand-primary bg-brand-primary/5' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                      <QrCode size={24} />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-bold text-slate-900">UPI QR Code</p>
                      <p className="text-xs text-slate-500">Scan with GPay, PhonePe, etc.</p>
                    </div>
                    {selectedMethod === 'upi_qr' && <div className="w-4 h-4 bg-brand-primary rounded-full" />}
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => setSelectedMethod('gpay')}
                      className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                        selectedMethod === 'gpay' ? 'border-brand-primary bg-brand-primary/5' : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <Smartphone size={20} className="text-slate-600" />
                      <span className="text-xs font-bold">Google Pay</span>
                    </button>
                    <button 
                      onClick={() => setSelectedMethod('phonepe')}
                      className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                        selectedMethod === 'phonepe' ? 'border-brand-primary bg-brand-primary/5' : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <Smartphone size={20} className="text-slate-600" />
                      <span className="text-xs font-bold">PhonePe</span>
                    </button>
                  </div>

                  <button 
                    onClick={() => setSelectedMethod('card')}
                    className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 ${
                      selectedMethod === 'card' ? 'border-brand-primary bg-brand-primary/5' : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                      <CreditCard size={24} />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-bold text-slate-900">Credit / Debit Card</p>
                      <p className="text-xs text-slate-500">Visa, Mastercard, RuPay</p>
                    </div>
                    {selectedMethod === 'card' && <div className="w-4 h-4 bg-brand-primary rounded-full" />}
                  </button>
                </div>

                {selectedMethod === 'upi_qr' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} 
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center mb-8 p-6 bg-slate-50 rounded-3xl border border-slate-100"
                  >
                    <div className="bg-white p-4 rounded-2xl shadow-sm mb-4">
                      <QRCodeSVG value={upiUri} size={160} />
                    </div>
                    <p className="text-xs text-slate-500 text-center">
                      Scan this QR code with any UPI app to pay <br />
                      <span className="font-bold text-slate-900">₹{amount.toFixed(2)}</span>
                    </p>
                  </motion.div>
                )}

                <button 
                  onClick={handlePayment}
                  disabled={isProcessing}
                  className="w-full py-4 bg-brand-primary hover:bg-green-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-green-200 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      Pay ₹{amount.toFixed(2)}
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
