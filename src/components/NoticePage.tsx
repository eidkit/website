import Head from '@docusaurus/Head';
import Layout from '@theme/Layout';
import type { ReactNode } from 'react';

interface NoticePageProps {
  title: string;
  description: string;
  heading: ReactNode;
  children: ReactNode;
}

/** Short standalone page, excluded from search engines. */
export default function NoticePage({ title, description, heading, children }: NoticePageProps): ReactNode {
  return (
    <Layout title={title} description={description}>
      <Head>
        <meta name="robots" content="noindex" />
      </Head>
      <main className="container notice-page">
        <h1>{heading}</h1>
        {children}
      </main>
    </Layout>
  );
}
