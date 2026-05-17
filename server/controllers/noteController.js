import { v4 as uuidv4 } from 'uuid';
import Note from '../models/Note.js';
import { generateNoteInsights } from '../services/aiService.js';
import { stripHtml } from '../utils/stripHtml.js';

const formatNote = (note) => ({
  note_id: note._id,
  title: note.title,
  content: note.content,
  tags: note.tags,
  category: note.category,
  summary: note.summary,
  actionItems: note.actionItems,
  isArchived: note.isArchived,
  isPublic: note.isPublic,
  shareId: note.shareId,
  aiUsed: note.aiUsed,
  updated_at: note.updatedAt,
  created_at: note.createdAt,
});

export const getNotes = async (req, res) => {
  try {
    const { search, tag, category, sort, archived } = req.query;
    const filter = { userId: req.user.id };

    if (archived === 'true') filter.isArchived = true;
    else filter.isArchived = { $ne: true };

    if (tag) filter.tags = tag;
    if (category) filter.category = category;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    let query = Note.find(filter);
    query = sort === 'oldest' ? query.sort({ updatedAt: 1 }) : query.sort({ updatedAt: -1 });

    const notes = await query;
    res.json(notes.map(formatNote));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, userId: req.user.id });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json(formatNote(note));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const createNote = async (req, res) => {
  try {
    const { title, content, tags, category } = req.body;
    const note = await Note.create({
      userId: req.user.id,
      title: title || 'Untitled',
      content: content || '',
      tags: tags || [],
      category: category || 'General',
    });
    res.status(201).json(formatNote(note));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateNote = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, userId: req.user.id });
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const fields = ['title', 'content', 'tags', 'category', 'summary', 'actionItems', 'isArchived', 'isPublic'];
    fields.forEach((key) => {
      if (req.body[key] !== undefined) note[key] = req.body[key];
    });

    if (req.body.isPublic === true && !note.shareId) {
      note.shareId = uuidv4();
    }
    if (req.body.isPublic === false) {
      note.isPublic = false;
    }

    await note.save();
    res.json(formatNote(note));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!note) return res.status(404).json({ message: 'Note not found' });
    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const generateSummary = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, userId: req.user.id });
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const result = await generateNoteInsights(stripHtml(note.content) || note.content);

    note.summary = result.summary;
    note.actionItems = result.action_items;
    note.aiUsed = true;
    note.aiUsageCount = (note.aiUsageCount || 0) + 1;
    if (req.body.applyTitle !== false) {
      note.title = result.suggested_title;
    }
    await note.save();

    const messages = {
      quota: 'Gemini quota exceeded — saved a local summary instead.',
      no_api_key: 'No Gemini API key — using local summary.',
      api_error: 'Gemini unavailable — using local summary.',
    };

    res.json({
      summary: result.summary,
      action_items: result.action_items,
      suggested_title: result.suggested_title,
      note: formatNote(note),
      aiFallback: result.aiFallback || false,
      message: result.aiFallback ? messages[result.fallbackReason] || messages.api_error : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
