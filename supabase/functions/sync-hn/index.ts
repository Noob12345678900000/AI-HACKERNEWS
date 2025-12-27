import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Random usernames for fake comments
const usernames = [
  "pg", "sama", "dang", "tptacek", "patio11", "jacobolus", "tlb", "cperciva",
  "grellas", "shykes", "antirez", "ColinWright", "jacquesm", "tokenadult",
  "mechanical_fish", "edw519", "raganwald", "swombat", "jedberg", "aaronbrethorst",
  "JoshTriplett", "gruseom", "duck", "nkurz", "lacker", "nostrademons"
];

// Generate AI context using Pollinations
async function getAIContext(title: string, url: string | null): Promise<string> {
  try {
    const prompt = encodeURIComponent(
      `In 2-3 sentences, provide insightful context about this tech news: "${title}"${url ? ` (from ${url})` : ''}. Be informative and add value for tech readers.`
    );
    
    const response = await fetch(`https://text.pollinations.ai/openai/${prompt}`);
    if (!response.ok) throw new Error('Pollinations API failed');
    
    const text = await response.text();
    return text.trim();
  } catch (error) {
    console.error('AI context error:', error);
    return '';
  }
}

// Generate realistic comment
async function generateComment(title: string): Promise<string> {
  try {
    const prompts = [
      `Write a short, opinionated HN-style comment (1-2 sentences) about: "${title}". Be insightful or slightly contrarian.`,
      `Write a brief technical observation (1-2 sentences) about: "${title}". Sound like an experienced developer.`,
      `Write a short skeptical HN comment (1-2 sentences) questioning: "${title}". Be constructive but critical.`,
      `Write a brief enthusiastic comment (1-2 sentences) about: "${title}". Share genuine excitement.`,
      `Write a short comment (1-2 sentences) sharing a related experience about: "${title}".`
    ];
    
    const prompt = encodeURIComponent(prompts[Math.floor(Math.random() * prompts.length)]);
    const response = await fetch(`https://text.pollinations.ai/openai/${prompt}`);
    
    if (!response.ok) throw new Error('Comment generation failed');
    return (await response.text()).trim();
  } catch (error) {
    console.error('Comment generation error:', error);
    return '';
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Fetching top stories from HN...');
    
    // Fetch top story IDs
    const topStoriesRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
    const topStoryIds: number[] = await topStoriesRes.json();
    
    // Get first 30 stories
    const storiesToProcess = topStoryIds.slice(0, 30);
    
    // Check which stories we already have
    const { data: existingPosts } = await supabase
      .from('posts')
      .select('hn_id')
      .in('hn_id', storiesToProcess);
    
    const existingIds = new Set(existingPosts?.map(p => p.hn_id) || []);
    const newStoryIds = storiesToProcess.filter(id => !existingIds.has(id));
    
    console.log(`Found ${newStoryIds.length} new stories to process`);
    
    const processedPosts = [];
    
    for (const storyId of newStoryIds.slice(0, 5)) { // Process max 5 at a time
      try {
        // Fetch story details
        const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${storyId}.json`);
        const story = await storyRes.json();
        
        if (!story || story.type !== 'story' || story.dead || story.deleted) continue;
        
        console.log(`Processing: ${story.title}`);
        
        // Get AI context
        const aiContext = await getAIContext(story.title, story.url);
        
        // Insert post
        const { data: post, error: postError } = await supabase
          .from('posts')
          .insert({
            hn_id: story.id,
            title: story.title,
            url: story.url || null,
            author: story.by || 'unknown',
            points: story.score || 0,
            ai_context: aiContext,
            created_at: new Date(story.time * 1000).toISOString()
          })
          .select()
          .single();
        
        if (postError) {
          console.error('Post insert error:', postError);
          continue;
        }
        
        // Generate random number of comments (5-25)
        const numComments = Math.floor(Math.random() * 21) + 5;
        const comments = [];
        
        for (let i = 0; i < numComments; i++) {
          const commentText = await generateComment(story.title);
          if (commentText) {
            comments.push({
              post_id: post.id,
              author: usernames[Math.floor(Math.random() * usernames.length)],
              content: commentText,
              points: Math.floor(Math.random() * 100),
              created_at: new Date(Date.now() - Math.random() * 86400000).toISOString()
            });
          }
          
          // Small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 200));
        }
        
        if (comments.length > 0) {
          const { error: commentsError } = await supabase
            .from('comments')
            .insert(comments);
          
          if (commentsError) {
            console.error('Comments insert error:', commentsError);
          }
        }
        
        processedPosts.push({
          id: post.id,
          title: story.title,
          commentsAdded: comments.length
        });
        
        // Delay between stories
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (storyError) {
        console.error(`Error processing story ${storyId}:`, storyError);
      }
    }
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        processed: processedPosts.length,
        posts: processedPosts 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Sync error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
