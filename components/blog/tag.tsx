import Link from "next/link";

type TagProps = {
  children: React.ReactNode;
  href?: string;
  count?: number;
  className?: string;
};

const Tag: React.FC<TagProps> = ({ children, href, count, className = "" }) => {
  const tagContent = (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span>
        <span className="text-muted-foreground">#</span>
        <span className="font-medium text-foreground">{children}</span>
      </span>
      {count ? (
        <span className="text-sm text-muted-foreground tabular-nums">
          {count}
        </span>
      ) : null}
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex cursor-pointer items-center rounded-sm bg-card px-4 py-2 text-sm no-underline transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {tagContent}
      </Link>
    );
  }

  return (
    <div className="inline-flex items-center rounded-sm bg-card px-4 py-2 text-sm">
      {tagContent}
    </div>
  );
};

export default Tag;
