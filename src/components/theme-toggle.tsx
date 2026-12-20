// The theme button in the top bar: one tap switches between light and dark. It starts from the
// theme in effect (the system's until the first tap), and a tap saves an explicit choice.
// Settings > Color mode is where to go back to Auto.
import { ThemeIcon } from "@/components/theme-icon";
import { Button } from "@/components/ui/button";
import { setPreference, useTheme } from "@/theme/theme";

export function ThemeToggle() {
	const theme = useTheme();
	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label="Dark theme"
			aria-pressed={theme === "dark"}
			className="text-muted-foreground"
			onClick={() => setPreference(theme === "dark" ? "light" : "dark")}
		>
			<ThemeIcon />
		</Button>
	);
}
