import mongoose from 'mongoose';
import Note from '../models/Note.js';

function last7DaysFilled(activityRows) {
  const map = Object.fromEntries(activityRows.map((d) => [d.date, d.count]));
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: map[key] || 0 });
  }
  return days;
}

export const getStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const allNotes = await Note.find({ userId });
    const notes = allNotes.filter((n) => !n.isArchived);

    const totalNotes = notes.length;
    const archivedCount = allNotes.filter((n) => n.isArchived).length;
    const publicCount = notes.filter((n) => n.isPublic).length;
    const taggedCount = notes.filter((n) => (n.tags || []).length > 0).length;

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    weekAgo.setHours(0, 0, 0, 0);

    const createdThisWeek = notes.filter((n) => new Date(n.createdAt) >= weekAgo).length;
    const editedThisWeek = notes.filter((n) => new Date(n.updatedAt) >= weekAgo).length;

    const recentlyEdited = [...notes]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 6)
      .map((n) => ({
        note_id: n._id,
        title: n.title,
        category: n.category,
        tags: n.tags || [],
        isPublic: n.isPublic,
        aiUsed: n.aiUsed,
        updated_at: n.updatedAt,
      }));

    const tagCount = {};
    notes.forEach((note) => {
      (note.tags || []).forEach((tag) => {
        tagCount[tag] = (tagCount[tag] || 0) + 1;
      });
    });

    const mostUsedTags = Object.entries(tagCount)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const categoryCount = {};
    notes.forEach((note) => {
      const cat = note.category || 'General';
      categoryCount[cat] = (categoryCount[cat] || 0) + 1;
    });

    const topCategories = Object.entries(categoryCount)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const aiNotesCount = notes.filter((n) => n.aiUsed).length;
    const totalAiUsage = notes.reduce((sum, n) => sum + (n.aiUsageCount || 0), 0);
    const aiAdoptionPercent = totalNotes ? Math.round((aiNotesCount / totalNotes) * 100) : 0;

    const weeklyRaw = await Note.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          updatedAt: { $gte: weekAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const weeklyActivity = last7DaysFilled(
      weeklyRaw.map((d) => ({ date: d._id, count: d.count }))
    );

    const editsThisWeek = weeklyActivity.reduce((sum, d) => sum + d.count, 0);

    res.json({
      totalNotes,
      archivedCount,
      publicCount,
      taggedCount,
      createdThisWeek,
      editedThisWeek,
      editsThisWeek,
      recentlyEdited,
      mostUsedTags,
      topCategories,
      aiUsage: {
        notesWithAi: aiNotesCount,
        totalGenerations: totalAiUsage,
        adoptionPercent: aiAdoptionPercent,
      },
      weeklyActivity,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
