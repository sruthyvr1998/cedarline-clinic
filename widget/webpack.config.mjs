// Webpack build for the embeddable booking widget (widget/src).
//
// The website is built by Next.js. The widget is different: it is one standalone script that other
// websites load with a <script> tag, so it needs its own bundle. Webpack puts the widget, React and
// styled-components into public/widget/cedarline-widget.js, and Next.js then serves that file at
// /widget/cedarline-widget.js like any other static file.
//
//   npm run build:widget   production build (minified, with a source map)
//   npm run dev:widget     dev server with a demo partner page at http://localhost:3001/demo.html
import path from "node:path";
import { fileURLToPath } from "node:url";
import HtmlWebpackPlugin from "html-webpack-plugin";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** @returns {import("webpack").Configuration} */
export default function widgetConfig(_env, argv) {
  const isProduction = argv.mode === "production";

  return {
    mode: isProduction ? "production" : "development",
    entry: { "cedarline-widget": path.join(projectRoot, "widget/src/index.ts") },
    output: {
      path: path.join(projectRoot, "public/widget"),
      // A fixed file name, so partner sites paste one <script> tag and never have to change it.
      filename: "[name].js",
      clean: true, // delete old files in public/widget before each build
    },
    resolve: {
      extensions: [".tsx", ".ts", ".js"],
      // The same "@/..." imports as the Next.js app, so the widget shares src/lib/slots.ts and
      // src/data/services.ts with the website instead of copying them.
      alias: { "@": path.join(projectRoot, "src") },
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: {
            loader: "ts-loader",
            // transpileOnly: just turn TypeScript into JavaScript here (fast).
            // Types are checked separately by `npm run typecheck`.
            options: { configFile: path.join(projectRoot, "widget/tsconfig.json"), transpileOnly: true },
          },
        },
      ],
    },
    plugins: [
      // An example partner page (widget/demo.html) with the widget script added to it.
      new HtmlWebpackPlugin({
        template: path.join(projectRoot, "widget/demo.html"),
        filename: "demo.html",
        // The dev server runs on port 3001, so in development the demo is told where the website
        // is. In production the demo is served by the website itself, at /widget/demo.html.
        templateParameters: { bookingOrigin: isProduction ? "" : "http://localhost:3000" },
      }),
    ],
    devtool: isProduction ? "source-map" : "eval-cheap-module-source-map",
    devServer: { port: 3001 },
    // Warn if the widget grows past 300 KB (minified, before compression).
    performance: {
      hints: isProduction ? "warning" : false,
      maxEntrypointSize: 300 * 1024,
      maxAssetSize: 300 * 1024,
    },
  };
}
