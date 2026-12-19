import { CheckCircle2, Info } from "lucide-react";
import { formatNaira, type Guide } from "@/lib/catalog";

export default function ServiceGuide({
  guide,
  service,
  selectedType,
}: {
  guide: Guide;
  service: string;
  selectedType?: string;
}) {
  const selected = guide.prices?.find((p) => p.label === selectedType);
  const hasPrice =
    guide.price !== undefined || !!guide.prices?.some((p) => p.naira !== null);
  return (
    <aside className="gt-enter space-y-4 rounded-2xl border border-teal-200 bg-[#F5FAF8] p-4 sm:p-5">
      <div>
        <h2 className="text-lg font-bold text-[#102E3B]">{service}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-700">
          {guide.description}
        </p>
      </div>
      {guide.prices && (
        <div className="overflow-hidden rounded-xl border border-teal-100 bg-white">
          <div className="flex items-center justify-between gap-2 bg-[#102E3B] px-3 py-3 text-xs font-bold text-white">
            <span>Transcript type</span>
            <span>Indicative price</span>
          </div>
          {guide.prices.map((p) => (
            <div
              key={p.label}
              className={
                "flex items-start justify-between gap-3 border-t border-slate-100 px-3 py-3 text-sm " +
                (selectedType === p.label ? "bg-teal-50 font-semibold" : "")
              }
            >
              <span>{p.label}</span>
              <span className="shrink-0 text-right font-semibold text-teal-900">
                {p.naira === null ? "Ask staff" : formatNaira(p.naira)}
              </span>
            </div>
          ))}
          {selected?.naira != null && (
            <div className="border-t border-teal-100 bg-teal-50 p-3 text-sm font-bold text-teal-900">
              Selected amount: {formatNaira(selected.naira)}
            </div>
          )}
        </div>
      )}
      {guide.price !== undefined && (
        <div className="rounded-xl bg-white p-3">
          <p className="text-xs font-semibold text-slate-600">
            Indicative price
          </p>
          <p className="text-xl font-bold text-teal-900">
            {formatNaira(guide.price)}
          </p>
        </div>
      )}
      {guide.requirements.length > 0 && (
        <div>
          <h3 className="font-bold text-[#102E3B]">What to prepare</h3>
          <ul className="mt-2 space-y-2">
            {guide.requirements.map((r) => (
              <li
                key={r}
                className="flex items-start gap-2 text-sm leading-6 text-slate-700"
              >
                <CheckCircle2
                  size={17}
                  className="mt-1 shrink-0 text-teal-700"
                />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
      {guide.notes?.map((note) => (
        <p
          key={note}
          className="flex items-start gap-2 rounded-lg bg-white p-3 text-sm leading-6 text-slate-700"
        >
          <Info size={18} className="mt-1 shrink-0 text-[#A1843C]" />
          {note}
        </p>
      ))}
      <p className="border-t border-teal-100 pt-3 text-xs leading-5 text-slate-600">
        {hasPrice
          ? "Listed amounts are from Glorious Twins Ltd. "
          : "Ask our team for pricing. "}
        Confirm the price breakdown with staff. Pay university and government
        fees only through their official channels; arrange Glorious Twins
        assistance and delivery charges on WhatsApp. We are an independent
        service provider.
      </p>
    </aside>
  );
}
