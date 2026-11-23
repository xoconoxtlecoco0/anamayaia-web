// Mensaje de estado accesible: los errores se anuncian con role="alert" y los avisos con role="status".
export function Alerta({ tipo, children }: { tipo: "error" | "info" | "aviso"; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className={`alerta ${tipo}`} role={tipo === "error" ? "alert" : "status"}>
      {children}
    </div>
  );
}
