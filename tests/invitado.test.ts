import { describe, expect, it } from "vitest";
import { CORREO_INVITADO, esInvitado, normalizarUsuario } from "@/lib/dominio/invitado";

describe("cuenta de invitado", () => {
  it("convierte el usuario «invitado» en el correo de la cuenta de demostración", () => {
    expect(normalizarUsuario("invitado")).toBe(CORREO_INVITADO);
    expect(normalizarUsuario("  Invitado ")).toBe(CORREO_INVITADO);
  });
  it("no altera otros correos", () => {
    expect(normalizarUsuario(" ana@correo.com ")).toBe("ana@correo.com");
  });
  it("reconoce la cuenta de invitado sin distinguir mayúsculas", () => {
    expect(esInvitado("INVITADO@anamayaia.app")).toBe(true);
    expect(esInvitado("otra@anamayaia.app")).toBe(false);
    expect(esInvitado(null)).toBe(false);
  });
});
