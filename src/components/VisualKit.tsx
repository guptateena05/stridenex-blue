import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { colors, typography } from '@/theme';

export type BannerVariant = 'blue' | 'indigo' | 'emerald' | 'amber' | 'violet';

const BANNER_PALETTES: Record<
  BannerVariant,
  { start: string; end: string; orb1: string; orb2: string }
> = {
  blue: {
    start: '#1E78F0',
    end: '#0B439E',
    orb1: 'rgba(255, 255, 255, 0.14)',
    orb2: 'rgba(147, 197, 253, 0.18)',
  },
  indigo: {
    start: '#2563EB',
    end: '#312E81',
    orb1: 'rgba(255, 255, 255, 0.13)',
    orb2: 'rgba(165, 180, 252, 0.18)',
  },
  emerald: {
    start: '#059669',
    end: '#065F46',
    orb1: 'rgba(255, 255, 255, 0.14)',
    orb2: 'rgba(167, 243, 208, 0.18)',
  },
  amber: {
    start: '#EA580C',
    end: '#B45309',
    orb1: 'rgba(255, 255, 255, 0.15)',
    orb2: 'rgba(253, 230, 138, 0.18)',
  },
  violet: {
    start: '#7C3AED',
    end: '#4C1D95',
    orb1: 'rgba(255, 255, 255, 0.14)',
    orb2: 'rgba(221, 214, 254, 0.18)',
  },
};

interface GradientSurfaceProps {
  variant?: BannerVariant;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Rich SVG linear-gradient surface with decorative translucent geometry.
 */
export const GradientSurface: React.FC<GradientSurfaceProps> = ({
  variant = 'blue',
  style,
  children,
}) => {
  const palette = BANNER_PALETTES[variant];
  const gradId = `grad_${variant}`;

  return (
    <View style={[styles.gradientWrap, style]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 220"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={palette.start} />
              <Stop offset="100%" stopColor={palette.end} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="400" height="220" fill={`url(#${gradId})`} />
          <Circle cx="360" cy="30" r="88" fill={palette.orb1} />
          <Circle cx="320" cy="190" r="68" fill={palette.orb2} />
          <Circle cx="24" cy="200" r="46" fill={palette.orb1} />
        </Svg>
      </View>
      {children}
    </View>
  );
};

interface InteractiveScaleCardProps {
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  children: React.ReactNode;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Tactile spring-animated pressable wrapper for cards & interactive tiles.
 */
export const InteractiveScaleCard: React.FC<InteractiveScaleCardProps> = ({
  onPress,
  disabled,
  style,
  accessibilityLabel,
  children,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.975,
      useNativeDriver: true,
      speed: 32,
      bounciness: 6,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 8,
    }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityLabel={accessibilityLabel}
      style={[style, { transform: [{ scale: scaleAnim }] }]}
    >
      {children}
    </AnimatedPressable>
  );
};

interface CircularProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  fillColor?: string;
  label?: string;
  labelColor?: string;
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  percent,
  size = 54,
  strokeWidth = 5,
  trackColor = 'rgba(255, 255, 255, 0.25)',
  fillColor = '#34D399',
  label,
  labelColor = '#FFFFFF',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * clamped) / 100;

  return (
    <View style={[styles.ringContainer, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={fillColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringLabelWrap}>
        <Text style={[styles.ringLabel, { color: labelColor }]}>
          {label ?? `${clamped}%`}
        </Text>
      </View>
    </View>
  );
};

export const PulseStatusDot: React.FC<{ active: boolean }> = ({ active }) => {
  const pulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (!active) {
      pulse.setValue(0.35);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);

  const dotColor = active ? '#34D399' : '#FBBF24';

  return (
    <View style={styles.pulseWrap}>
      <Animated.View
        style={[
          styles.pulseHalo,
          { backgroundColor: dotColor, opacity: pulse },
        ]}
      />
      <View style={[styles.pulseCore, { backgroundColor: dotColor }]} />
    </View>
  );
};

export const SpotlightVectorArtwork: React.FC<{
  kind: 'verified' | 'nearby' | 'profile' | 'salary';
  size?: number;
}> = ({ kind, size = 66 }) => {
  if (kind === 'verified') {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Circle cx="32" cy="32" r="30" fill="rgba(255,255,255,0.16)" />
        <Path
          d="M32 10L49 17V31C49 42.2 41.6 51.4 32 54C22.4 51.4 15 42.2 15 31V17L32 10Z"
          fill="#FFFFFF"
          fillOpacity={0.95}
        />
        <Path
          d="M25 32.5L29.8 37.2L39.5 26.8"
          stroke="#059669"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (kind === 'nearby') {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Circle cx="32" cy="32" r="30" fill="rgba(255,255,255,0.15)" />
        <Circle
          cx="32"
          cy="32"
          r="21"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <Path
          d="M32 14C24.8 14 19 19.8 19 27C19 36.8 32 50 32 50C32 50 45 36.8 45 27C45 19.8 39.2 14 32 14Z"
          fill="#FFFFFF"
          fillOpacity={0.95}
        />
        <Circle cx="32" cy="27" r="5.5" fill="#1769E0" />
      </Svg>
    );
  }
  if (kind === 'salary') {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <Circle cx="32" cy="32" r="30" fill="rgba(255,255,255,0.16)" />
        <Circle cx="32" cy="32" r="19" fill="#FFFFFF" fillOpacity={0.95} />
        <Path
          d="M25 22H39M25 28H39M28 22C32.5 22 34.5 24.5 34.5 28C34.5 31.8 31.5 34 26 34L36.5 43"
          stroke="#EA580C"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Circle cx="32" cy="32" r="30" fill="rgba(255,255,255,0.16)" />
      <Rect
        x="15"
        y="16"
        width="34"
        height="32"
        rx="8"
        fill="#FFFFFF"
        fillOpacity={0.95}
      />
      <Circle cx="26" cy="29" r="5" fill="#6D28D9" />
      <Path
        d="M20 41C20.8 37.5 23.2 36 26 36C28.8 36 31.2 37.5 32 41"
        stroke="#6D28D9"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <Rect x="35" y="25" width="9" height="3" rx="1.5" fill="#7C3AED" />
      <Rect x="35" y="31" width="7" height="3" rx="1.5" fill="#C4B5FD" />
    </Svg>
  );
};

export const EmptyStateArtwork: React.FC<{
  kind?: 'jobs' | 'offers' | 'apps';
  size?: number;
}> = ({ kind = 'jobs', size = 84 }) => {
  const accent =
    kind === 'offers' ? '#7C3AED' : kind === 'apps' ? '#059669' : colors.primary.DEFAULT;
  const soft =
    kind === 'offers' ? '#EDE9FE' : kind === 'apps' ? '#D1FAE5' : colors.primary.soft;

  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" fill="none">
      <Circle cx="48" cy="48" r="42" fill={soft} />
      <Rect
        x="24"
        y="28"
        width="48"
        height="40"
        rx="10"
        fill="#FFFFFF"
        stroke={accent}
        strokeWidth="2.5"
      />
      <Path
        d="M36 28V23C36 20.8 37.8 19 40 19H56C58.2 19 60 20.8 60 23V28"
        stroke={accent}
        strokeWidth="2.5"
      />
      <Circle cx="48" cy="48" r="9" fill={soft} />
      <Path
        d="M44 48L47 51L53 44.5"
        stroke={accent}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

const styles = StyleSheet.create({
  gradientWrap: {
    overflow: 'hidden',
    position: 'relative',
  },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabelWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
  },
  pulseWrap: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseHalo: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  pulseCore: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
});
