import "./fonts.css";
import "./style.css";
import { themeScript } from "./theme";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Zehin</title>
        <link rel="icon" href="./favicon.ico" type="image/x-icon" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
