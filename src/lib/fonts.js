import { Inter } from 'next/font/google';

// One typeface for the whole site: Inter, latin subset, swapped in when loaded.
export const bodyFont = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

export const fontVariables = bodyFont.variable;
