import Link from "next/link";
import { LuPlus } from "react-icons/lu";
import { getMetrics, ranges, readRange, type Metrics } from "@/features/analytics/data";
import { SourceIcon } from "@/features/analytics/source-icon";
import { sourceLabel } from "@/features/analytics/sources";
import { requireAdmin } from "@/lib/supabase";

export const metadata = { title: "Resumen" };

const fmt = new Intl.NumberFormat("es-AR");
const dayFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function Change({ now, before, days }: { now: number; before: number; days: number }) {
  if (!before) return <p className="kpi-change">Sin datos de los {days} días anteriores</p>;
  const pct = Math.round(((now - before) / before) * 100);
  const word = pct > 0 ? "más" : "menos";
  return (
    <p className="kpi-change">
      {pct === 0 ? "Igual que" : <><span className={pct > 0 ? "up" : "down"}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)} %</span> {word} que</>} los {days} días anteriores
    </p>
  );
}

function niceMax(n: number) {
  if (n <= 5) return 5;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= n)!;
}

function VisitsChart({ daily }: { daily: Metrics["daily"] }) {
  const max = niceMax(Math.max(...daily.map((d) => d.views), 1));
  const ticks = [max, max / 2, 0];
  const labelEvery = Math.ceil(daily.length / 6);
  return (
    <figure className="chart">
      <div className="chart-plot">
        <div className="chart-grid" aria-hidden="true">
          {ticks.map((t) => <div key={t}><span>{fmt.format(t)}</span></div>)}
        </div>
        <ol className={"chart-bars" + (daily.length > 45 ? " dense" : "")}>
          {daily.map((d) => {
            const date = new Date(d.day + "T00:00:00Z");
            return (
              <li key={d.day} tabIndex={0} aria-label={longDay.format(date) + ": " + d.views + " visitas"}>
                <span className="bar" style={{ height: (d.views / max) * 100 + "%" }} />
                <span className="tip" role="tooltip">
                  <strong>{longDay.format(date)}</strong>
                  {fmt.format(d.views)} visitas · {fmt.format(d.visitors)} visitantes
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="chart-x" aria-hidden="true">
        {daily.map((d, i) => <span key={d.day}>{i % labelEvery === 0 ? dayFmt.format(new Date(d.day + "T00:00:00Z")) : ""}</span>)}
      </div>
      <details className="chart-table">
        <summary>Ver los datos por día</summary>
        <table>
          <thead><tr><th>Día</th><th>Visitas</th><th>Visitantes</th></tr></thead>
          <tbody>{daily.toReversed().map((d) => <tr key={d.day}><td>{longDay.format(new Date(d.day + "T00:00:00Z"))}</td><td>{fmt.format(d.views)}</td><td>{fmt.format(d.visitors)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

function BarList({ rows, empty }: { rows: { key: string; label: React.ReactNode; value: number; extra?: React.ReactNode }[]; empty: string }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ol className="bar-list">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="bar-list-row"><span className="bar-list-label">{r.label}</span><span className="num">{fmt.format(r.value)}</span>{r.extra}</div>
          <span className="bar-list-bar" style={{ width: (r.value / max) * 100 + "%" }} />
        </li>
      ))}
    </ol>
  );
}

export default async function Overview({ searchParams }: PageProps<"/panel">) {
  await requireAdmin();
  const days = readRange((await searchParams).dias);
  const m = await getMetrics(days);
  const kpis = [
    { label: "Visitas", value: m.views, prev: m.prev_views, hint: "Páginas vistas en el sitio" },
    { label: "Visitantes", value: m.visitors, prev: m.prev_visitors, hint: "Personas distintas por día, sumadas" },
    { label: "Clics en WhatsApp", value: m.whatsapp, prev: m.prev_whatsapp, hint: "Veces que tocaron un botón de WhatsApp" },
    { label: "Consultas", value: m.inquiries, prev: m.prev_inquiries, hint: "Formularios recibidos" },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Resumen</h1>
        <div className="head-actions">
          <nav className="segmented" aria-label="Período">
            {ranges.map((r) => <Link key={r} href={"/panel?dias=" + r} aria-current={r === days ? "page" : undefined}>{r} días</Link>)}
          </nav>
          <Link href="/panel/propiedades/nueva" className="btn"><LuPlus size={18} aria-hidden="true" /> Nueva propiedad</Link>
        </div>
      </div>

      <section className="kpis" aria-label={"Totales de los últimos " + days + " días"}>
        {kpis.map((k) => (
          <div key={k.label} className="kpi" title={k.hint}>
            <p className="kpi-label">{k.label}</p>
            <p className="kpi-value">{fmt.format(k.value)}</p>
            <Change now={k.value} before={k.prev} days={days} />
          </div>
        ))}
      </section>

      <section className="pane">
        <div className="pane-head">
          <h2>Visitas por día</h2>
          <p className="muted">{m.mobile_share} % desde el celular</p>
        </div>
        {m.views ? <VisitsChart daily={m.daily} /> : <p className="muted">Todavía no hay visitas en este período. Compartí el enlace del sitio en Instagram y en WhatsApp para empezar a medir.</p>}
      </section>

      <div className="pane-row">
        <section className="pane">
          <div className="pane-head"><h2>Propiedades más vistas</h2><span className="muted">Visitas · WhatsApp</span></div>
          <BarList empty="Cuando alguien abra una ficha, va a aparecer acá."
            rows={m.top_properties.map((p) => ({
              key: p.id, value: p.views,
              label: <Link href={"/panel/propiedades/" + p.id}>{p.title}</Link>,
              extra: <span className="num wa-num" title="Clics en WhatsApp desde la ficha">{fmt.format(p.whatsapp)}</span>,
            }))} />
        </section>
        <section className="pane">
          <div className="pane-head"><h2>De dónde llegan</h2></div>
          <BarList empty="Sin datos todavía."
            rows={m.referrers.map((r) => ({ key: r.source, value: r.views, label: <span className="source-label"><SourceIcon source={r.source} />{sourceLabel(r.source)}</span> }))} />
        </section>
      </div>
    </>
  );
}
