// The theme switcher in the top bar: a menu with System, Light and Dark.
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";

import { ThemeIcon } from "@/components/theme-icon";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setPreference, useThemePreference } from "@/theme/theme";
import type { ThemePreference } from "@/theme/theme";

const options = [
	{ value: "system", label: "System", icon: MonitorIcon },
	{ value: "light", label: "Light", icon: SunIcon },
	{ value: "dark", label: "Dark", icon: MoonIcon },
] as const;

function isPreference(value: string): value is ThemePreference {
	return options.some((option) => option.value === value);
}

export function ThemeMenu() {
	const preference = useThemePreference();
	const current = options.find((option) => option.value === preference) ?? options[0];

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="ghost"
						size="icon"
						aria-label={`Theme: ${current.label}`}
						className="text-muted-foreground"
					/>
				}
			>
				<ThemeIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-40">
				<DropdownMenuRadioGroup
					value={preference}
					onValueChange={(value: string) => {
						if (isPreference(value)) {
							setPreference(value);
						}
					}}
				>
					<DropdownMenuLabel>Theme</DropdownMenuLabel>
					{options.map((option) => (
						<DropdownMenuRadioItem key={option.value} value={option.value}>
							<option.icon />
							{option.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
