// Utilidades de fechas en hora local (los hábitos se registran por día local de la persona).

function aTexto(d: Date): string {
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Fecha local en formato AAAA-MM-DD, desplazada "desplazamiento" días respecto de "base".
export function fechaLocal(desplazamiento = 0, base: Date = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12, 0, 0, 0);
  d.setDate(d.getDate() + desplazamiento);
  return aTexto(d);
}

// Últimos "n" días terminando en "hoy" (el más antiguo primero).
export function ultimosDias(n: number, hoy: string): string[] {
  const [a, m, d] = hoy.split("-").map(Number);
  const base = new Date(a, m - 1, d, 12, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => fechaLocal(i - (n - 1), base));
}

export function formatoCorto(fecha: string): string {
  const [, m, d] = fecha.split("-");
  return `${d}/${m}`;
}
