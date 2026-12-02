import { redirect } from "next/navigation";

// Los entrenamientos ahora viven en la sección «Entrenamiento»; se conserva la dirección anterior.
export default function Entrenamientos() {
  redirect("/rutinas?vista=historial");
}
