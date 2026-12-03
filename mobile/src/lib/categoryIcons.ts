import {
	Apple01Icon,
	ApplePieIcon,
	Bread01Icon,
	BroccoliIcon,
	ChocolateIcon,
	ChopsticksIcon,
	LeafyGreenIcon,
	MilkCartonIcon,
	SodaCanIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react-native";

const CATEGORY_ICONS: Record<string, IconSvgElement> = {
	obst: Apple01Icon,
	gemuese: BroccoliIcon,
	kraeuter: LeafyGreenIcon,
	"brot-backwaren": Bread01Icon,
	vorraete: MilkCartonIcon,
	selbstgemachtes: ApplePieIcon,
	getraenke: SodaCanIcon,
	"suesses-snacks": ChocolateIcon,
	sonstiges: ChopsticksIcon,
};

const FALLBACK_ICON = ChopsticksIcon;

export function getCategoryIcon(slug: string) {
	return CATEGORY_ICONS[slug] ?? FALLBACK_ICON;
}
