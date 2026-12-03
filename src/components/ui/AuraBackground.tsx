"use client";

const STATIC_DUST_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='%2318181b' fill-opacity='0.032'%3E%3Ccircle cx='12' cy='18' r='0.7'/%3E%3Ccircle cx='47' cy='9' r='0.55'/%3E%3Ccircle cx='88' cy='24' r='0.8'/%3E%3Ccircle cx='109' cy='11' r='0.5'/%3E%3Ccircle cx='28' cy='51' r='0.6'/%3E%3Ccircle cx='66' cy='43' r='0.75'/%3E%3Ccircle cx='101' cy='62' r='0.6'/%3E%3Ccircle cx='16' cy='86' r='0.75'/%3E%3Ccircle cx='54' cy='79' r='0.55'/%3E%3Ccircle cx='83' cy='96' r='0.7'/%3E%3Ccircle cx='113' cy='107' r='0.5'/%3E%3Ccircle cx='35' cy='112' r='0.65'/%3E%3C/g%3E%3C/svg%3E\")";

export function AuraBackground() {
  return (
    <div
      aria-hidden="true"
      style={{
        top: 0,
        bottom: 0,
        backgroundColor: "#FAFAFA",
        backgroundImage: [
          STATIC_DUST_DATA_URI,
          "radial-gradient(92% 58% at 50% -6%, rgba(251, 191, 36, 0.36) 0%, rgba(251, 146, 60, 0.20) 36%, rgba(254, 243, 199, 0.14) 58%, transparent 78%)",
          "radial-gradient(66% 52% at 90% 18%, rgba(249, 115, 22, 0.19) 0%, rgba(253, 186, 116, 0.08) 45%, transparent 72%)",
          "radial-gradient(64% 50% at 10% 34%, rgba(250, 204, 21, 0.22) 0%, rgba(254, 240, 138, 0.09) 44%, transparent 70%)",
          "radial-gradient(75% 45% at 50% 92%, rgba(253, 186, 116, 0.14) 0%, transparent 65%)",
        ].join(", "),
        backgroundRepeat: "repeat, no-repeat, no-repeat, no-repeat, no-repeat",
        backgroundSize: "120px 120px, 100% 100%, 100% 100%, 100% 100%, 100% 100%",
      }}
      className="fixed left-0 right-0 min-h-[100lvh] pointer-events-none z-0"
    />
  );
}
