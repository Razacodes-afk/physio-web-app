import "./print-sheet.css";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { PrintToolbar } from "@/components/print-toolbar";
import { patientAge } from "@/lib/age";
import { fmtDate } from "@/lib/utils";
import { getSessionPrintData } from "@/server/actions/sessions";
import { getPostures } from "@/server/actions/postures";

const SEX: Record<string, string> = { male: "M", female: "F", other: "O" };
const PER_PAGE = 6;

function parseSocial(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const vals = Object.values(obj).filter(
      (v): v is string => typeof v === "string" && v.trim() !== "",
    );
    return vals.length ? vals.slice(0, 2).join(" · ") : null;
  } catch {
    return raw.trim() || null;
  }
}

function qrTarget(s: {
  website: string | null;
  whatsapp: string | null;
  phone: string | null;
}): string | null {
  if (s.website?.trim()) {
    const w = s.website.trim();
    return /^https?:\/\//i.test(w) ? w : `https://${w}`;
  }
  const num = (s.whatsapp || s.phone || "").replace(/\D/g, "");
  if (!num) return null;
  // Pakistan local format 03xx... -> international 923xx...
  const intl = num.startsWith("0") ? `92${num.slice(1)}` : num;
  return s.whatsapp ? `https://wa.me/${intl}` : `tel:+${intl}`;
}

export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ auto?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const [data, library] = await Promise.all([
    getSessionPrintData(id),
    getPostures({ includeInactive: true }),
  ]);
  if (!data) notFound();
  const { session, patient, settings } = data;

  const byId = new Map(library.map((p) => [p.id, p]));
  const rows = [...session.postures].sort((a, b) => a.sortOrder - b.sortOrder);
  const n = rows.length;
  const pages: (typeof rows)[] = [];
  for (let i = 0; i < rows.length; i += PER_PAGE) pages.push(rows.slice(i, i + PER_PAGE));
  if (pages.length === 0) pages.push([]);

  const age = patientAge(patient.dateOfBirth, patient.age);
  const sex = patient.gender ? (SEX[patient.gender] ?? "") : "";
  const ageSex = [age != null ? String(age) : "—", sex || "—"].join(" / ");

  const advice = (session.adviceLine ?? "").trim();
  const adviceShown = advice.length > 140 ? `${advice.slice(0, 139).trimEnd()}…` : advice;

  const social = parseSocial(settings.socialLinks);
  const contact = [
    settings.phone,
    settings.whatsapp && settings.whatsapp !== settings.phone
      ? `WhatsApp ${settings.whatsapp}`
      : null,
    settings.address,
    social,
    /bring this sheet/i.test(settings.printFooterText ?? "")
      ? null
      : "Bring this sheet next visit",
  ]
    .filter(Boolean)
    .join(" · ");

  let qrSvg: string | null = null;
  if (settings.showQrOnPrint) {
    const target = qrTarget(settings);
    if (target) {
      try {
        qrSvg = await QRCode.toString(target, { type: "svg", margin: 0 });
      } catch {
        qrSvg = null;
      }
    }
  }

  return (
    <div className="ps-backdrop">
      <PrintToolbar
        backHref={`/patients/${patient.id}/sessions/${session.id}`}
        autoPrint={sp.auto === "1"}
      />

      {pages.map((chunk, pi) => {
        const isFourGrid = chunk.length <= 4;
        return (
          <div className="ps-sheet" key={pi}>
            <header className="ps-header">
              {settings.logoPath ? (
                // eslint-disable-next-line @next/next/no-img-element -- local upload
                <img src={settings.logoPath} alt="" className="ps-logo" />
              ) : (
                <span />
              )}
              <div className="ps-doctor">
                <div className="ps-doctor-name">{settings.doctorName}</div>
                {settings.qualifications && (
                  <div className="ps-doctor-quals">{settings.qualifications}</div>
                )}
              </div>
            </header>

            <section className="ps-bar">
              <div className="ps-badge">
                <small>SESSION</small>
                <strong>{session.sessionNo}</strong>
              </div>
              <div className="ps-fields">
                <div className="ps-field">
                  <span>Name</span>
                  <b>{patient.fullName}</b>
                </div>
                <div className="ps-field">
                  <span>Age/Sex</span>
                  <b>{ageSex}</b>
                </div>
                <div className="ps-field">
                  <span>ID</span>
                  <b>{patient.code}</b>
                </div>
                <div className="ps-field">
                  <span>Date</span>
                  <b>{fmtDate(session.date)}</b>
                </div>
                <div className="ps-field">
                  <span>Problem</span>
                  <b>{session.chiefComplaint || "—"}</b>
                </div>
                <div className="ps-field">
                  <span>Pain</span>
                  <b>{session.painScore != null ? `${session.painScore}/10` : "—"}</b>
                </div>
                <div className="ps-field ps-fee">
                  <span>Fee</span>
                  <b>
                    {settings.currency} {session.fee.toLocaleString("en-US")}
                  </b>
                  {session.isPaid ? (
                    <span className="ps-paid">PAID</span>
                  ) : (
                    <span className="ps-unpaid">UNPAID</span>
                  )}
                </div>
                <div className="ps-field">
                  <span>Next</span>
                  <b>{session.nextVisitDate ? fmtDate(session.nextVisitDate) : "—"}</b>
                </div>
              </div>
            </section>

            {pi === 0 && adviceShown && (
              <div className="ps-advice">
                <b>ADVICE</b>
                <span>{adviceShown}</span>
              </div>
            )}

            <div className="ps-title">
              <h2>
                YOUR HOME EXERCISES <span>({n})</span>
                {pages.length > 1 && (
                  <span>
                    {" "}
                    · page {pi + 1} of {pages.length}
                  </span>
                )}
              </h2>
              <span className="ps-urdu-title">آپ کی گھریلو ورزشیں</span>
            </div>

            <div className={`ps-grid ${isFourGrid ? "ps-grid-4" : "ps-grid-6"}`}>
              {chunk.map((r, i) => {
                const lib = byId.get(r.postureId);
                const title = r.titleSnap ?? lib?.title ?? "Posture";
                const image = r.imagePathSnap ?? lib?.imagePath ?? "";
                const instruction = r.shortInstructionSnap ?? lib?.shortInstruction ?? "";
                const urdu = lib?.shortInstructionUr ?? "";
                const note = (r.note ?? "").trim();
                const chips: { big: string; small: string }[] = [];
                if (r.reps != null) chips.push({ big: String(r.reps), small: r.repsUnit || "times" });
                if (r.sets != null)
                  chips.push({ big: String(r.sets), small: r.sets === 1 ? "set" : "sets" });
                if (r.holdSecs) chips.push({ big: `${r.holdSecs}s`, small: "hold" });
                if (r.timesPerDay) chips.push({ big: `${r.timesPerDay}×`, small: "a day" });
                return (
                  <div className="ps-card" key={r.id}>
                    <div className="ps-photo">
                      {image && (
                        // eslint-disable-next-line @next/next/no-img-element -- local upload
                        <img src={image} alt="" />
                      )}
                    </div>
                    <div className="ps-body">
                      <div className="ps-name">
                        <span className="ps-num">{pi * PER_PAGE + i + 1}</span>
                        <b>{title}</b>
                      </div>
                      {chips.length > 0 && (
                        <div className="ps-chips">
                          {chips.map((c) => (
                            <div className="ps-chip" key={c.small + c.big}>
                              <strong>{c.big}</strong>
                              <small>{c.small}</small>
                            </div>
                          ))}
                        </div>
                      )}
                      {instruction && <p className="ps-instr">{instruction}</p>}
                      {note && <p className="ps-note">Note: {note}</p>}
                      {urdu && <p className="ps-instr-ur">{urdu}</p>}
                    </div>
                  </div>
                );
              })}
            </div>

            <footer className="ps-footer">
              <div className="ps-footer-text">
                {settings.printFooterText && (
                  <div className="ps-marketing">{settings.printFooterText}</div>
                )}
                <div className="ps-contact">{contact}</div>
              </div>
              {qrSvg && <div className="ps-qr" dangerouslySetInnerHTML={{ __html: qrSvg }} />}
            </footer>
          </div>
        );
      })}
    </div>
  );
}