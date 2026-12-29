export function ReadOnlyNotice() {
  return (
    <p className="admin-notice">
      This copy of the site can&apos;t change its own files, because its host is read-only. You can still write here and
      download the article, then commit it to <code>content/blogs</code>.
    </p>
  );
}
