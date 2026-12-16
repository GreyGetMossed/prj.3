// Serves public resumes, the resume directory, and the signed-in owner's view.
import { getResumeOwnerId, signInRequired } from '../../server/auth.js';
import { connectDatabase } from '../../server/database.js';
import { ResumeItem, ResumeUser, resumeIdPattern } from '../../server/models.js';

const headers = { 'Cache-Control': 'no-store' };



// Choose the requested view and check the token for My resume requests.
export default async (request) => {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  }

  const query = new URL(request.url).searchParams;
  console.log(query)
  const mine = query.get('mine') === '1';
  const directory = query.get('directory') === '1';
  const resumeId = query.get('resume');
  const cat = query.get("job_title");

  const filter = (cat)? {job_title: cat}:{}

  if (resumeId !== null && !resumeIdPattern.test(resumeId)) {
    return Response.json({ error: 'Invalid resume ID.' }, { status: 400, headers });
  }
  if (!mine && !directory && resumeId === null) {
    return Response.json({ error: 'Choose a resume or request the directory.' }, { status: 400, headers });
  }
  // My resume uses the identity from the verified token. Public reads use the URL.
  const ownerId = mine ? await getResumeOwnerId(request) : null;
  if (mine && !ownerId) return signInRequired();

  try {
    await connectDatabase();
    if (directory && !mine) {
      const resumes = await listPublicResumes();
      return Response.json(resumes, { headers });
    }
const theFilter = { ownerId: ownerId ?? resumeId , ...filter}
console.log(theFilter)

    const items = await ResumeItem.find(theFilter).select('-ownerId').lean();
    return Response.json(mine ? { items, resumeId: ownerId } : items, { headers });
  } catch (error) {
    console.error('Resume API error:', error.name);
    return Response.json({ error: 'Unable to process the request. Please try again later.' }, { status: 500 });
  }
};

export const config = { path: '/api/resume-items' };
