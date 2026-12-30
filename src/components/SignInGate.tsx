import React from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export function SignInGate({
  title,
  description,
  icon = 'lock',
}: {
  title: string;
  description: string;
  icon?: 'lock' | 'shield';
}) {
  const { signInWithGoogle, signingIn, authError } = useAuth();

  return (
    <div className="max-w-lg mx-auto my-12 px-4">
      <div className="bg-white border border-[#E6E1D3] rounded-2xl p-8 text-center shadow-sm">
        <div className="flex justify-center mb-5">
          <BrandLogo variant="light-bg" size="md" />
        </div>
        <div className="w-12 h-12 rounded-full bg-[#F8F5EA] text-[#123B2A] flex items-center justify-center mx-auto mb-4">
          {icon === 'shield' ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
        </div>
        <h1 className="text-2xl font-bold text-[#123B2A] mb-2">{title}</h1>
        <p className="text-sm text-[#52635A] leading-relaxed mb-6">{description}</p>
        {authError && (
          <p className="mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {authError}
          </p>
        )}
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          disabled={signingIn}
          className="w-full py-3 px-6 rounded-full bg-[#123B2A] text-white text-sm font-semibold hover:bg-[#2F8F4E] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {signingIn ? 'Opening Google Sign-In…' : 'Continue with Google'}
        </button>
        <p className="mt-4 text-xs text-[#6B7A72]">
          Role-based access and data permissions are enforced in Firebase Firestore security rules.
        </p>
      </div>
    </div>
  );
}
