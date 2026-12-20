// The sun that becomes the moon. One SVG, no JS state: the dark variant (data-theme on <html>) drives
// every part, so the page never animates on load and the icon follows the theme from any source.
//   - the disc grows and a second disc slides across it, cutting the crescent (mask);
//   - the eight rays fade out, each a little after the last, while the set turns an eighth;
//   - one ease-out curve, 380ms: it runs a few times a day, so it can be seen, not felt as delay.
// Reduced motion keeps the change but drops the movement: the parts cross-fade instead.
import { useId } from "react";

const rays = [0, 45, 90, 135, 180, 225, 270, 315];

export function ThemeIcon({ className }: { className?: string }) {
	const maskId = useId();
	return (
		<svg
			data-slot="theme-icon"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			aria-hidden="true"
			className={className ?? "size-4"}
		>
			<mask id={maskId}>
				<rect width="24" height="24" fill="white" stroke="none" />
				<circle
					cx="17"
					cy="7"
					r="7.5"
					fill="black"
					stroke="none"
					className="translate-x-[13px] -translate-y-[13px] transition-transform duration-[380ms] ease-(--ease-out) [transform-box:fill-box] motion-reduce:transition-none dark:translate-x-0 dark:translate-y-0"
				/>
			</mask>
			<circle
				cx="12"
				cy="12"
				r="5"
				fill="currentColor"
				mask={`url(#${maskId})`}
				className="origin-center scale-100 transition-transform duration-[380ms] ease-(--ease-out) [transform-box:fill-box] motion-reduce:transition-none dark:scale-[1.7]"
			/>
			<g className="origin-center rotate-0 transition-transform duration-[380ms] ease-(--ease-out) [transform-box:view-box] motion-reduce:transition-none dark:rotate-45">
				{rays.map((angle, index) => (
					<line
						key={angle}
						x1="12"
						y1="1.5"
						x2="12"
						y2="3.5"
						transform={`rotate(${angle} 12 12)`}
						style={{ transitionDelay: `${index * 12}ms` }}
						className="opacity-100 transition-opacity duration-200 ease-(--ease-out) dark:opacity-0"
					/>
				))}
			</g>
		</svg>
	);
}
