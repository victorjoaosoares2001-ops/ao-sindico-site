import { exportTable } from "@/admin/export";
import { registrationWhere } from "@/admin/registrations";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime, slugify } from "@/lib/format";
import { can } from "@/lib/permissions";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "agenda")) return new Response("Não autorizado", { status: 401 });
  const sp = new URL(req.url).searchParams;
  const foi = sp.get("foi");
  const evento = sp.get("evento");
  const tipo = sp.get("tipo");
  const [regs, event] = await Promise.all([
    db.eventRegistration.findMany({
      where: registrationWhere({ evento, tipo, q: sp.get("q"), foi }),
      orderBy: { name: "asc" },
      include: { event: { select: { title: true } } },
    }),
    evento ? db.event.findUnique({ where: { id: evento }, select: { title: true, slug: true } }) : null,
  ]);
  const what = `${foi === "sim" ? "Presentes" : foi === "nao" ? "Ausentes" : "Inscritos"}${tipo ? ` - ${tipo}` : ""}`;
  const header = ["Nome", "E-mail", "Telefone", "Condomínio", "Tipo", "Cidade", "Unidades", ...(event ? [] : ["Evento"]), "Inscrito em"];
  const rows = regs.map((r) => [r.name, r.email, r.phone, r.condo, r.role, r.city, r.units, ...(event ? [] : [r.event.title]), formatDateTime(r.createdAt)]);
  return exportTable(sp.get("formato"), event ? `${what} · ${event.title}` : what, slugify(`${what} ${event?.slug ?? ""}`), header, rows);
}
