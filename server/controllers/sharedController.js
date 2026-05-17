import Note from '../models/Note.js';

export const getSharedNote = async (req, res) => {
  try {
    const note = await Note.findOne({ shareId: req.params.shareId, isPublic: true });
    if (!note) {
      return res.status(404).json({ message: 'Shared note not found or is private' });
    }

    res.json({
      title: note.title,
      content: note.content,
      tags: note.tags,
      category: note.category,
      summary: note.summary,
      actionItems: note.actionItems,
      updated_at: note.updatedAt,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
