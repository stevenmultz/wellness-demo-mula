"use client";

const STATIC_DUST_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Cg fill='%2318181b' fill-opacity='0.065'%3E%3Ccircle cx='12' cy='18' r='0.75'/%3E%3Ccircle cx='47' cy='9' r='0.6'/%3E%3Ccircle cx='88' cy='24' r='0.85'/%3E%3Ccircle cx='109' cy='11' r='0.55'/%3E%3Ccircle cx='28' cy='51' r='0.65'/%3E%3Ccircle cx='66' cy='43' r='0.8'/%3E%3Ccircle cx='101' cy='62' r='0.65'/%3E%3Ccircle cx='16' cy='86' r='0.8'/%3E%3Ccircle cx='54' cy='79' r='0.6'/%3E%3Ccircle cx='83' cy='96' r='0.75'/%3E%3Ccircle cx='113' cy='107' r='0.55'/%3E%3Ccircle cx='35' cy='112' r='0.7'/%3E%3Ccircle cx='72' cy='14' r='0.5'/%3E%3Ccircle cx='5' cy='64' r='0.6'/%3E%3Ccircle cx='91' cy='48' r='0.55'/%3E%3Ccircle cx='42' cy='88' r='0.65'/%3E%3C/g%3E%3Cg fill='%23ffffff' fill-opacity='0.18'%3E%3Ccircle cx='22' cy='31' r='0.7'/%3E%3Ccircle cx='76' cy='68' r='0.75'/%3E%3Ccircle cx='105' cy='35' r='0.6'/%3E%3Ccircle cx='61' cy='105' r='0.7'/%3E%3C/g%3E%3C/svg%3E\")";

export function AuraBackground() {
  return (
    <div
      aria-hidden="true"
      style={{
        backgroundColor: "#FAFAFA",
        backgroundImage: [
          STATIC_DUST_DATA_URI,
          "radial-gradient(100% 56% at 50% -4%, rgba(245, 158, 11, 0.44) 0%, rgba(251, 146, 60, 0.25) 36%, rgba(254, 243, 199, 0.16) 60%, transparent 82%)",
          "radial-gradient(68% 52% at 92% 20%, rgba(249, 115, 22, 0.24) 0%, rgba(253, 186, 116, 0.10) 46%, transparent 74%)",
          "radial-gradient(66% 50% at 8% 36%, rgba(250, 204, 21, 0.28) 0%, rgba(254, 240, 138, 0.11) 46%, transparent 72%)",
          "radial-gradient(80% 45% at 50% 96%, rgba(251, 191, 36, 0.18) 0%, transparent 66%)",
        ].join(", "),
        backgroundRepeat: "repeat, no-repeat, no-repeat, no-repeat, no-repeat",
        backgroundSize: "120px 120px, 100% 100%, 100% 100%, 100% 100%, 100% 100%",
      }}
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
