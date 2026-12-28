import "server-only";
import { evaluate } from "@mdx-js/mdx";
import rehypeShiki from "@shikijs/rehype";
import type { MDXComponents } from "mdx/types";
import dynamic from "next/dynamic";
import Link from "next/link";
import * as runtime from "react/jsx-runtime";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/blog/CodeBlock";
import { getCaseStudy } from "@/content/projects";
import type { Post } from "./blog";

export interface TocEntry {
  id: string;
  text: string;
  depth: 2 | 3;
}

interface TreeNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: TreeNode[];
}

const textOf = (node: TreeNode): string => node.value ?? (node.children ?? []).map(textOf).join("");

/** Collects h2 and h3 while the tree is already in hand. */
function collectHeadings(into: TocEntry[]) {
  return () => (tree: TreeNode) => {
    for (const node of tree.children ?? []) {
      const depth = node.tagName === "h2" ? 2 : node.tagName === "h3" ? 3 : null;
      if (depth && typeof node.properties?.id === "string") {
        into.push({ id: node.properties.id, text: textOf(node), depth });
      }
    }
  };
}

// Interactive pieces for .mdx articles. Each one loads only where it is used.
const MedallionDemo = dynamic(() => import("@/components/projects/MedallionDemo").then((module) => module.MedallionDemo));
const ArchitectureDiagram = dynamic(() =>
  import("@/components/projects/ArchitectureDiagram").then((module) => module.ArchitectureDiagram),
);

function Architecture({ project }: { project: string }) {
  const diagram = getCaseStudy(project)?.architecture;
  if (!diagram) throw new Error(`"${project}" has no architecture diagram.`);
  return (
    <figure className="embed">
      <ArchitectureDiagram diagram={diagram} />
      <figcaption className="mt-4 text-small text-fg-3">{diagram.title}. Select a part to see what it does.</figcaption>
    </figure>
  );
}

const components: MDXComponents = {
  a: ({ href = "", children, ...rest }) =>
    href.startsWith("/") ? (
      <Link href={href} {...rest}>
        {children}
      </Link>
    ) : (
      <a href={href} {...rest}>
        {children}
      </a>
    ),
  pre: (props) => <CodeBlock {...props} />,
  table: (props) => (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  ),
  // The article title is the page's h1, so a stray one in the text steps down.
  h1: (props) => <h2 {...props} />,
  Note: ({ children }: { children: React.ReactNode }) => <aside className="note">{children}</aside>,
  Architecture,
  MedallionDemo: () => (
    <div className="embed">
      <MedallionDemo heading="h3" />
    </div>
  ),
};

export async function renderPost(post: Pick<Post, "body" | "format">) {
  const toc: TocEntry[] = [];
  const { default: Content } = await evaluate(post.body, {
    ...runtime,
    format: post.format,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeSlug,
      collectHeadings(toc),
      [
        rehypeShiki,
        {
          themes: { light: "github-light-high-contrast", dark: "github-dark-default" },
          defaultColor: false,
          // Load a language when an article uses it. Loading all 300 took six seconds.
          langs: [],
          lazy: true,
          fallbackLanguage: "text",
          transformers: [
            {
              name: "language-label",
              pre(this: { options: { lang: string } }, node: TreeNode) {
                node.properties = { ...node.properties, "data-language": this.options.lang };
              },
            },
          ],
        },
      ],
    ],
  });
  return { content: <Content components={components} />, toc };
}
