/** Aviso passageiro. A região existe mesmo vazia, para o leitor de tela anunciar o texto. */
export function Toast({ message }: { message?: string }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-32 z-20 flex justify-center lg:bottom-6">
      {message && <p className="max-w-full rounded-lg bg-surface px-4 py-2 break-all shadow-2xl">{message}</p>}
    </div>
  )
}
