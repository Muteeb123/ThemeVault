import { icons } from './icons';

export default function Icon({ name, size = 20, strokeWidth = 1.75, ...props }) {
  const Component = icons[name] ?? icons.code;
  return <Component size={size} strokeWidth={strokeWidth} aria-hidden="true" focusable="false" {...props} />;
}
