import {
  AirVent,
  Baby,
  Box,
  Bus,
  Car,
  Coffee,
  CookingPot,
  Droplets,
  Flame,
  Footprints,
  Gamepad2,
  Glasses,
  HardHat,
  HeartPulse,
  House,
  Leaf,
  PiggyBank,
  Shirt,
  Sun,
  Users,
  Wind,
} from 'lucide-react';

const ICONS = {
  AirVent,
  Baby,
  Box,
  Bus,
  Car,
  Coffee,
  CookingPot,
  Droplets,
  Flame,
  Footprints,
  Gamepad2,
  Glasses,
  HardHat,
  HeartPulse,
  House,
  Leaf,
  PiggyBank,
  Shirt,
  Sun,
  Users,
  Wind,
};

/** Renders a Lucide icon from a string name (lets plain data reference icons). */
export default function Icon({ name, ...props }) {
  const Cmp = ICONS[name] ?? Leaf;
  return <Cmp aria-hidden="true" {...props} />;
}
