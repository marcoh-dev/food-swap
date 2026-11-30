import { useRouter } from "expo-router";
import { useEffect } from "react";

// The Neu tab opens the listing form as a modal (app/listings/new.tsx) instead of switching here;
// the tab bar only needs this route. A link to /new still lands here, so it moves on to the
// Angebote tab and opens the form from there
export default function New() {
	const router = useRouter();

	useEffect(() => {
		router.navigate("/listings");
		router.push("/listings/new");
	}, [router]);

	return null;
}
