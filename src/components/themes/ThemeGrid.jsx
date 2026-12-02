import ThemeCard from './ThemeCard';
import styles from './ThemeGrid.module.css';

export default function ThemeGrid({ themes, priorityCount = 0, headingLevel }) {
  return (
    <ul className={styles.grid}>
      {themes.map((theme, index) => (
        <li key={theme.id}>
          <ThemeCard theme={theme} priority={index < priorityCount} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
