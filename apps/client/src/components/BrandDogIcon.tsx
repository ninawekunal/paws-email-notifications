import SvgIcon, { type SvgIconProps } from "@mui/material/SvgIcon";

export function BrandDogIcon(props: SvgIconProps) {
  return (
    <SvgIcon viewBox="0 0 96 96" {...props}>
      {/* Round floppy ears (drawn first, behind head) */}
      <circle cx="30" cy="25" r="14" fill="#C87E2A" />
      <circle cx="66" cy="25" r="14" fill="#C87E2A" />
      {/* Head */}
      <circle cx="48" cy="54" r="28" fill="#F28938" />
      {/* Inner ears (drawn after head, appear in the visible ear portion above head) */}
      <circle cx="30" cy="21" r="8" fill="#F6A86A" />
      <circle cx="66" cy="21" r="8" fill="#F6A86A" />
      {/* Snout / muzzle */}
      <ellipse cx="48" cy="66" rx="14" ry="9" fill="#F6B386" />
      {/* Eyes */}
      <circle cx="37" cy="47" r="6.5" fill="#2E2A28" />
      <circle cx="59" cy="47" r="6.5" fill="#2E2A28" />
      <circle cx="39" cy="44.5" r="2.1" fill="#fff" />
      <circle cx="61" cy="44.5" r="2.1" fill="#fff" />
      {/* Nose */}
      <ellipse cx="48" cy="60" rx="6" ry="4" fill="#2E2A28" />
      {/* Mouth */}
      <path
        d="M43 65 Q48 70 53 65"
        fill="none"
        stroke="#2E2A28"
        strokeLinecap="round"
        strokeWidth="2"
      />
    </SvgIcon>
  );
}
