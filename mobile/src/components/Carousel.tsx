import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, type HostInstance, useWindowDimensions, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import Slide, { INITIAL_SLIDE_HEIGHT, SLIDE_PADDING_HEIGHT } from "@/components/Slide";
import { useIsAppActive } from "@/hooks/useIsAppActive";
import { SLIDES } from "@/lib/slides";
import { cn } from "@/lib/utils";

const EDGE = 16;
const GAP = 24;

// Long enough to read a slide's text
const AUTOPLAY_MS = 10000;

export default function Carousel() {
	const { t } = useTranslation();
	const [width, setWidth] = useState(0);
	const [index, setIndex] = useState(0);
	// All slides as tall as the one with the most text (it grows with larger font sizes). Measured
	// from the text, which doesn't depend on the slide's height, so measuring can't feed back.
	const [slideHeight, setSlideHeight] = useState<number>();

	const slideWidth = Math.max(width - EDGE * 2, 0);
	const interval = slideWidth + GAP;

	const listRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
	// With "Reduce motion" turned on, nothing moves by itself
	const reduceMotion = useReducedMotion();
	// Once swiped by hand, the slides stay where the user put them
	const [isAutoplaying, setIsAutoplaying] = useState(true);

	const carouselRef = useRef<HostInstance>(null);
	const { height: windowHeight } = useWindowDimensions();
	// Behind another tab or screen, or with the app in the background, the autoplay stops
	const isFocused = useIsFocused();
	const isAppActive = useIsAppActive();
	const isRunning = isAutoplaying && isFocused && isAppActive && !reduceMotion && interval > 0;

	// A few seconds after each slide change, on to the next one; after the last, back to the first.
	// While the carousel is scrolled out of view, the slide stays and it's checked again later.
	useEffect(() => {
		if (!isRunning) return;
		const timer = setInterval(() => {
			carouselRef.current?.measureInWindow((_x, y, _width, height) => {
				if (y + height <= 0 || y >= windowHeight) return;
				const next = (index + 1) % SLIDES.length;
				listRef.current?.scrollToOffset({ offset: next * interval, animated: true });
			});
		}, AUTOPLAY_MS);
		return () => clearInterval(timer);
	}, [index, interval, isRunning, windowHeight]);

	return (
		<View ref={carouselRef} className="gap-1">
			<FlatList
				testID="carousel"
				className="-mx-4"
				contentContainerStyle={{ paddingHorizontal: EDGE }}
				data={SLIDES}
				keyExtractor={(slide) => slide.id}
				horizontal
				// iOS only scrolls to the top on a tap on the status bar if exactly one scroll view on the screen
				// allows it: the screen's list, not this one
				scrollsToTop={false}
				ref={listRef}
				// Swiping by hand stops the autoplay
				onScrollBeginDrag={() => setIsAutoplaying(false)}
				showsHorizontalScrollIndicator={false}
				snapToInterval={interval}
				snapToAlignment="start"
				decelerationRate="fast"
				disableIntervalMomentum
				ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
				onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
				scrollEventThrottle={16}
				onScroll={(e) => {
					if (!interval) return;
					const next = Math.round(e.nativeEvent.contentOffset.x / interval);
					if (next !== index) setIndex(next);
				}}
				// Without it, every slide change also re-renders all slides
				strictMode
				// Only once the width is known: at width 0, the text would wrap after every letter and its
				// measured height would make all slides far too tall
				renderItem={({ item, index: slideIndex }) =>
					slideWidth > 0 ? (
						<View style={{ width: slideWidth }} className="pt-1 pb-4">
							<Slide
								title={t(`about.slides.${item.id}.title`)}
								body={t(`about.slides.${item.id}.body`)}
								source={item.source}
								image={item.image}
								height={slideHeight ?? INITIAL_SLIDE_HEIGHT}
								position={slideIndex + 1}
								total={SLIDES.length}
								onTextHeight={(textHeight) => {
									const needed = Math.ceil(textHeight + SLIDE_PADDING_HEIGHT);
									setSlideHeight((current) => Math.max(current ?? 0, needed));
								}}
							/>
						</View>
					) : null
				}
			/>
			<View className="flex-row justify-center gap-1.5">
				{SLIDES.map((slide, i) => (
					<View
						key={slide.id}
						className={cn(
							"h-1.5 w-1.5 rounded-full",
							// Calm, in the page's colors, so they don't compete with the slides: the current
							// one like muted text, the others like the borders
							i === index ? "bg-muted-foreground" : "bg-border",
						)}
					/>
				))}
			</View>
		</View>
	);
}
