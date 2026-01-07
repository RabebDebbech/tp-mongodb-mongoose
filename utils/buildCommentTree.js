function buildCommentTree(comments) {
  const byId = new Map();
  const roots = [];

  for (const c of comments) {
    byId.set(String(c._id), { ...c, replies: [] });
  }

  for (const c of comments) {
    const id = String(c._id);
    const node = byId.get(id);
    if (c.parentComment) {
      const parent = byId.get(String(c.parentComment));
      if (parent) parent.replies.push(node);
      else roots.push(node); // parent absent -> root fallback
    } else {
      roots.push(node);
    }
  }

  return roots;
}

module.exports = buildCommentTree;
