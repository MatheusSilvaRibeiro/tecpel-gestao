import { Copy, Eye, EyeOff, KeyRound, RefreshCw, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import { ApiError } from '../services/api-client';

export interface PasswordSubmission {
  currentPassword?: string;
  newPassword: string;
}

interface PasswordDialogProps {
  open: boolean;
  title: string;
  description: string;
  submitLabel: string;
  requireCurrentPassword?: boolean;
  generatedPassword?: string;
  onGenerate?: () => void;
  onClose: () => void;
  onSubmit: (values: PasswordSubmission) => Promise<unknown>;
}

export function PasswordDialog({
  open,
  title,
  description,
  submitLabel,
  requireCurrentPassword = false,
  generatedPassword,
  onGenerate,
  onClose,
  onSubmit,
}: PasswordDialogProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCurrentPassword('');
    setNewPassword(generatedPassword ?? '');
    setConfirmation(generatedPassword ?? '');
    setShowPassword(Boolean(generatedPassword));
    setError('');
    setSuccess(false);
  }, [generatedPassword, open]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 12) {
      setError('A nova senha precisa ter pelo menos 12 caracteres.');
      return;
    }
    if (newPassword !== confirmation) {
      setError('A confirmação da senha não confere.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onSubmit({
        ...(requireCurrentPassword ? { currentPassword } : {}),
        newPassword,
      });
      setSuccess(true);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Não foi possível alterar a senha.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-stone-950/55 p-0 backdrop-blur-sm sm:place-items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="password-dialog-title"
        className="w-full rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
              <KeyRound size={19} />
            </span>
            <div>
              <h2 id="password-dialog-title" className="text-lg font-bold">
                {title}
              </h2>
              <p className="mt-1 text-sm text-stone-500">{description}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>

        {success ? (
          <div className="mt-6">
            <p
              role="status"
              className="rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
            >
              Senha alterada com sucesso.
            </p>
            <button
              type="button"
              className="mt-5 w-full rounded-xl bg-stone-950 px-4 py-3 font-semibold text-white"
              onClick={onClose}
            >
              Concluir
            </button>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            {requireCurrentPassword && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">
                  Senha atual
                </span>
                <input
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </label>
            )}
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                Nova senha
              </span>
              <div className="flex gap-2">
                <input
                  className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="grid size-12 shrink-0 place-items-center rounded-xl border border-stone-200 text-stone-500 hover:bg-stone-50"
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            {onGenerate && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-semibold hover:bg-stone-50"
                  onClick={onGenerate}
                >
                  <RefreshCw size={16} /> Gerar outra
                </button>
                <button
                  type="button"
                  className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 py-2.5 text-sm font-semibold hover:bg-stone-50"
                  onClick={() =>
                    void navigator.clipboard?.writeText(newPassword)
                  }
                >
                  <Copy size={16} /> Copiar senha
                </button>
              </div>
            )}
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                Confirmar nova senha
              </span>
              <input
                className="w-full rounded-xl border border-stone-200 px-3.5 py-3 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={12}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </label>
            <p className="text-xs text-stone-500">
              Use pelo menos 12 caracteres. Evite senhas reutilizadas.
            </p>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            <button
              className="w-full rounded-xl bg-stone-950 px-4 py-3 font-semibold text-white disabled:opacity-50"
              disabled={submitting}
            >
              {submitting ? 'Salvando...' : submitLabel}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
