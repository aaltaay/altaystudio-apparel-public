import { useEffect } from 'react';

interface SchemaOrgProps {
  data: Record<string, any>;
}

export function SchemaOrg({ data }: SchemaOrgProps) {
  useEffect(() => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(data);
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, [data]);

  return null;
}
