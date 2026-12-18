import { ExternalLink, Sparkles } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Alert } from '../../../components/feedback/Alert';
import type { GroupDetail } from '../../../types/database';

export function ResultSection({ result }: { result: GroupDetail['result'] }) {
  if (!result) {
    return <Alert variant="warning">No encontramos tu asignación en este sorteo.</Alert>;
  }

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-rose-50 to-white border-rose-200 text-center py-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700 mb-2">
          <Sparkles className="w-4 h-4" />
          Te ha tocado regalar a
        </span>
        <p className="text-3xl font-extrabold text-slate-900 break-words">{result.receiver_name}</p>
        <p className="text-xs text-slate-500 mt-2">Es un secreto: no se lo cuentes a nadie.</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Lista de deseos de {result.receiver_name}</h2>
        {result.receiver_wishes.length === 0 ? (
          <p className="text-sm text-slate-500">
            {result.receiver_name} no añadió deseos. ¡Sorpréndele con una idea propia!
          </p>
        ) : (
          <ul className="space-y-2.5">
            {result.receiver_wishes.map((wish, idx) => (
              <li key={wish.id} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1">
                <p className="text-sm font-semibold text-slate-900 break-words">
                  {idx + 1}. {wish.title}
                </p>
                {wish.description && <p className="text-xs text-slate-600 break-words">{wish.description}</p>}
                {wish.url && (
                  <a
                    href={wish.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline break-all"
                  >
                    Abrir enlace de referencia
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
