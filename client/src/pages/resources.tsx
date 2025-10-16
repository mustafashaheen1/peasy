import React, { useState } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BookOpenText, 
  MessageCircle, 
  Calendar, 
  Award, 
  Clock, 
  Lightbulb,
  ThumbsUp,
  Users,
  Search,
  HeartHandshake,
  GraduationCap,
  Sparkles,
  Headphones
} from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAuth } from '@/context/AuthContext';

export default function Resources() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('best-practices');
  const isMentor = user?.userType === 'Mentor';
  const isMentee = user?.userType === 'Mentee';

  // Default title and description (for admin or unauthenticated users)
  let pageTitle = "Mentoring Resources";
  let pageDescription = "Guides, tools and best practices for the mentoring program";

  // Customized titles and descriptions based on user type
  if (isMentor) {
    pageTitle = "Coach Resources";
    pageDescription = "Expert guides and tools to help you become an effective coach";
  } else if (isMentee) {
    pageTitle = "Learner Resources";
    pageDescription = "Resources to help you make the most of your peer coaching experience";
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{pageTitle}</h1>
          <p className="text-muted-foreground">{pageDescription}</p>
        </div>
      </div>

      <Tabs defaultValue="best-practices" className="space-y-4" onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-2 md:grid-cols-4 mb-4">
          <TabsTrigger value="best-practices" className="data-[state=active]:high-contrast-text text-neutral-700 font-medium">Best Practices</TabsTrigger>
          <TabsTrigger value="goals" className="data-[state=active]:high-contrast-text text-neutral-700 font-medium">Goal Setting</TabsTrigger>
          <TabsTrigger value="time" className="data-[state=active]:high-contrast-text text-neutral-700 font-medium">Time Management</TabsTrigger>
          <TabsTrigger value="resources" className="data-[state=active]:high-contrast-text text-neutral-700 font-medium">Reading & Resources</TabsTrigger>
        </TabsList>

        {/* Best Practices Tab */}
        <TabsContent value="best-practices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isMentee ? "Getting the Most From Your Coach" : "Being an Effective Coach"}</CardTitle>
              <CardDescription>
                {isMentee ? "How to prepare for and engage in productive coaching sessions" : "Best practices for guiding and supporting your learners"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <ThumbsUp className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Do's</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                      {isMentee ? (
                        <>
                          <li>Prepare for each session with clear questions and topics</li>
                          <li>Share your goals and challenges openly</li>
                          <li>Take notes during meetings</li>
                          <li>Follow through on action items</li>
                          <li>Express gratitude and update your coach on your progress</li>
                          <li>Respect your coach's time and expertise</li>
                        </>
                      ) : (
                        <>
                          <li>Actively listen to understand your mentee's needs</li>
                          <li>Ask open-ended questions that promote reflection</li>
                          <li>Share relevant experiences, not just advice</li>
                          <li>Provide constructive feedback with specifics</li>
                          <li>Help set realistic goals and track progress</li>
                          <li>Maintain confidentiality and build trust</li>
                        </>
                      )}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Communication Tips</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isMentee ? (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Ask Specific Questions</h4>
                            <p className="text-sm text-muted-foreground">
                              Replace "How can I improve?" with "What specific skills would make me more effective in client presentations?"
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Respect Boundaries</h4>
                            <p className="text-sm text-muted-foreground">
                              Honor agreed-upon meeting times and communication channels. Be mindful of your mentor's other commitments.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Be Receptive to Feedback</h4>
                            <p className="text-sm text-muted-foreground">
                            Listen without defensiveness, ask clarifying questions, and show how you've 
                            applied their guidance in your work or decisions.
                          </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Powerful Questions</h4>
                            <p className="text-sm text-muted-foreground">
                              Ask "What would success look like to you?" instead of "Here's what you should do..."
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Active Listening</h4>
                            <p className="text-sm text-muted-foreground">
                              Paraphrase to confirm understanding: "It sounds like you're saying..." and "What I'm hearing is..."
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Constructive Feedback</h4>
                            <p className="text-sm text-muted-foreground">
                              Use the situation-behavior-impact model and focus on specific, observable behaviors.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Meeting Structure</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isMentee ? (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Before</h4>
                            <p className="text-sm text-muted-foreground">
                              Share an agenda and any relevant materials 2-3 days ahead. Include progress updates on previous action items.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">During</h4>
                            <p className="text-sm text-muted-foreground">
                              Start with a quick update, focus on key topics, ask for specific advice, and summarize takeaways.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">After</h4>
                            <p className="text-sm text-muted-foreground">
                              Send a thank-you with key points discussed, agreed-upon action items, and questions for next time.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">First Meeting</h4>
                            <p className="text-sm text-muted-foreground">
                              Establish rapport, clarify expectations, discuss confidentiality, and set initial goals.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Regular Sessions</h4>
                            <p className="text-sm text-muted-foreground">
                              Check in on well-being, review action items, focus on key development areas, and set next steps.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Final Meeting</h4>
                            <p className="text-sm text-muted-foreground">
                              Celebrate achievements, reflect on growth, discuss continued development, and provide closure.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Success Stories</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      {isMentee 
                        ? "Successful learners share these common behaviors: they come prepared with specific questions, actively implement feedback, maintain regular communication, show appreciation, and pay it forward by coaching others."
                        : "Effective coaches balance challenging and supporting their partners, adapt their style to individual needs, share both successes and failures, remain patient through setbacks, and take satisfaction in their partner's growth."
                      }
                    </p>
                    <div className="p-4 border rounded-md bg-background">
                      <blockquote className="italic text-sm text-muted-foreground">
                        "{isMentee 
                          ? "My coach helped me navigate a difficult career transition. The key was being vulnerable about my struggles while also being proactive with solutions. I didn't just ask 'What should I do?' but rather 'Here's what I'm thinking - what am I missing?'"
                          : "The most rewarding coaching relationship I've had was with someone who initially seemed very different from me. By focusing on asking questions rather than giving immediate advice, I learned that my role wasn't to create a mini-me but to help them discover their own unique path to success."
                        }"
                      </blockquote>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Goal Setting Tab */}
        <TabsContent value="goals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isMentee ? "Setting Goals with Your Coach" : "Helping Your Learner Set Goals"}</CardTitle>
              <CardDescription>
                {isMentee ? "Framework for defining and achieving your professional goals" : "Guide your learners through effective goal-setting processes"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Search className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">The SMART Framework</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium">Specific</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee 
                            ? "Define exactly what you want to accomplish. Instead of 'Improve my presentation skills,' try 'Deliver a 10-minute presentation without relying on notes.'" 
                            : "Help your mentee narrow down general aspirations to concrete outcomes. Ask: 'What exactly would success look like?'"
                          }
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Measurable</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee 
                            ? "Include metrics to track progress. For example: 'Receive an average feedback score of 4/5 on clarity from audience members.'" 
                            : "Guide mentees to identify how they'll know they've succeeded. Ask: 'How will you measure your progress?'"
                          }
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Achievable</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee 
                            ? "Be ambitious but realistic given your current resources and constraints. Consider: 'What skills and resources do I already have?'" 
                            : "Help balance ambition with realism. Ask: 'What might get in the way?' and 'What resources do you need?'"
                          }
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Relevant</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee 
                            ? "Ensure your goal aligns with your broader career aspirations and values. Ask yourself: 'Why does this matter to me?'" 
                            : "Connect goals to larger aspirations. Ask: 'How does this goal connect to your bigger vision?'"
                          }
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Time-bound</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee 
                            ? "Set a clear deadline. For example: 'Deliver my first presentation to the team by the end of next quarter.'" 
                            : "Establish clear timeframes. Ask: 'By when would you like to achieve this?' and 'What are the milestones along the way?'"
                          }
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Types of Development Goals</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium">Skill Development</h4>
                        <p className="text-sm text-muted-foreground">
                          Learning new technical or soft skills
                        </p>
                        <p className="text-sm text-muted-foreground mt-1 italic">
                          Example: "Learn Python basics to automate data analysis tasks by completing an online course within three months."
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Relationship Building</h4>
                        <p className="text-sm text-muted-foreground">
                          Expanding networks and improving communication
                        </p>
                        <p className="text-sm text-muted-foreground mt-1 italic">
                          Example: "Expand my professional network by having coffee with one person from another department each month."
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Experience Acquisition</h4>
                        <p className="text-sm text-muted-foreground">
                          Taking on new responsibilities or projects
                        </p>
                        <p className="text-sm text-muted-foreground mt-1 italic">
                          Example: "Lead a small project team within the next six months to develop project management experience."
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Problem Solving</h4>
                        <p className="text-sm text-muted-foreground">
                          Addressing specific workplace challenges
                        </p>
                        <p className="text-sm text-muted-foreground mt-1 italic">
                          Example: "Reduce customer response time by 20% by implementing a new workflow by year-end."
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium">Career Advancement</h4>
                        <p className="text-sm text-muted-foreground">
                          Positioning for new roles or responsibilities
                        </p>
                        <p className="text-sm text-muted-foreground mt-1 italic">
                          Example: "Complete required certification and two stretch assignments to qualify for a senior role within 18 months."
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Goal-Setting Worksheet</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {isMentee 
                      ? "Use this worksheet to develop your professional goals before discussing them with your mentor." 
                      : "Share this framework with your mentee to help structure your goal-setting conversation."
                    }
                  </p>
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="item-1">
                      <AccordionTrigger className="text-sm font-medium">
                        Step 1: Reflection Questions
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground space-y-2">
                        <p>• What achievements am I most proud of in my career so far?</p>
                        <p>• What tasks or activities energize me the most?</p>
                        <p>• What skills do others recognize in me?</p>
                        <p>• What do I want my career to look like in 3-5 years?</p>
                        <p>• What knowledge or skills am I missing to get there?</p>
                        <p>• What challenges or obstacles am I currently facing?</p>
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-2">
                      <AccordionTrigger className="text-sm font-medium">
                        Step 2: Draft Goal Statements
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground space-y-2">
                        <p>For each goal, write a statement following the SMART criteria:</p>
                        <p className="italic">I will [specific action/outcome] by [deadline] as measured by [metrics], which will help me [relevance to larger aspiration].</p>
                        <p>Example: "I will improve my public speaking skills by delivering three team presentations by June 30th, as measured by collecting feedback scores averaging 4/5 or higher, which will help me prepare for a leadership role."</p>
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-3">
                      <AccordionTrigger className="text-sm font-medium">
                        Step 3: Action Planning
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground space-y-2">
                        <p>For each goal, outline:</p>
                        <p>• Resources needed (courses, books, people)</p>
                        <p>• Specific actions with deadlines</p>
                        <p>• Potential obstacles and solutions</p>
                        <p>• How your mentor can specifically help</p>
                        <p>• How and when you'll measure progress</p>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Time Management Tab */}
        <TabsContent value="time" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isMentee ? "Effective Time Management for Career Growth" : "Time Management Strategies for Mentors"}</CardTitle>
              <CardDescription>
                {isMentee ? "Strategies to balance daily work with development activities" : "Tips for balancing mentoring responsibilities with your other commitments"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground mb-4">
                {isMentee 
                  ? "One of the biggest challenges in professional development is finding time for growth activities alongside your regular workload. These strategies can help you make consistent progress toward your goals." 
                  : "Mentoring is a significant commitment that requires deliberate time management. These strategies can help you maximize your impact while maintaining your other responsibilities."
                }
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{isMentee ? "Time Blocking Techniques" : "Mentoring Time Management"}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isMentee ? (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Development Hours</h4>
                            <p className="text-sm text-muted-foreground">
                              Schedule 2-3 non-negotiable hours each week specifically for skill-building activities. Treat these as important as client meetings.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Two-Minute Rule</h4>
                            <p className="text-sm text-muted-foreground">
                              If a development task takes less than two minutes (e.g., sending a networking email), do it immediately rather than putting it off.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Timeboxing</h4>
                            <p className="text-sm text-muted-foreground">
                              Allocate fixed time periods to specific activities. For example: "I'll work on this online course for exactly 30 minutes today."
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Learning Sprints</h4>
                            <p className="text-sm text-muted-foreground">
                              Dedicate focused blocks of 25 minutes (Pomodoro technique) to learning, followed by a 5-minute break to maintain energy and focus.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Set Clear Boundaries</h4>
                            <p className="text-sm text-muted-foreground">
                              Decide in advance how much time you can realistically dedicate to mentoring activities each month and communicate this clearly.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Batch Similar Activities</h4>
                            <p className="text-sm text-muted-foreground">
                              Schedule all mentoring sessions within specific days or time blocks when possible to minimize context-switching.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Leverage Calendar Blocking</h4>
                            <p className="text-sm text-muted-foreground">
                              Block preparation time before meetings and reflection time afterward directly in your calendar.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Reusable Resources</h4>
                            <p className="text-sm text-muted-foreground">
                              Create a personal library of articles, exercises, and resources you can quickly share with different mentees facing similar challenges.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{isMentee ? "Weekly Planning Template" : "Mentoring Session Planning"}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isMentee ? (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Sunday Planning</h4>
                            <p className="text-sm text-muted-foreground">
                              Take 30 minutes each Sunday to review your development goals and schedule specific activities for the coming week.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Three Big Rocks</h4>
                            <p className="text-sm text-muted-foreground">
                              Identify the three most important development activities for the week and schedule them first before other commitments fill your calendar.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Energy Mapping</h4>
                            <p className="text-sm text-muted-foreground">
                              Schedule challenging learning activities during your peak energy times (e.g., early morning for many people).
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Friday Reflection</h4>
                            <p className="text-sm text-muted-foreground">
                              End each week with 15 minutes of reflection: What did you accomplish? What obstacles arose? How will you adjust next week?
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Pre-Session Planning (15 min)</h4>
                            <p className="text-sm text-muted-foreground">
                              Review previous notes, identify key topics to discuss, and prepare thought-provoking questions or resources.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Session Structure (45-60 min)</h4>
                            <p className="text-sm text-muted-foreground">
                              • Check-in and build rapport (5-10 min)<br />
                              • Progress review and challenges (15-20 min)<br />
                              • Focused discussion and advice (15-20 min)<br />
                              • Action plan and next steps (5-10 min)
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Post-Session Notes (10 min)</h4>
                            <p className="text-sm text-muted-foreground">
                              Document key discussions, insights, agreed actions, and preparation needs for the next session.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Productivity Hacks</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="item-1">
                      <AccordionTrigger className="text-sm font-medium">
                        Overcoming Procrastination
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground space-y-2">
                        <p>• <strong>5-Minute Start:</strong> Commit to working on a task for just 5 minutes. Once started, you'll often continue.</p>
                        <p>• <strong>Implementation Intentions:</strong> Create "if-then" plans like "If it's Tuesday at 10am, then I'll work on my project for 30 minutes."</p>
                        <p>• <strong>Visualization:</strong> Spend 2 minutes visualizing yourself completing the task and the satisfaction you'll feel.</p>
                        <p>• <strong>Accountability Partner:</strong> Share your weekly goals with a colleague or friend who will check in on your progress.</p>
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-2">
                      <AccordionTrigger className="text-sm font-medium">
                        Digital Focus Tools
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground space-y-2">
                        <p>• <strong>Focus Apps:</strong> Use apps like Forest, Freedom, or Focus@Will to block distractions during dedicated work periods.</p>
                        <p>• <strong>Notification Batching:</strong> Set specific times to check email and messages rather than responding immediately.</p>
                        <p>• <strong>Digital Minimalism:</strong> Remove non-essential apps from your phone home screen that tempt you to procrastinate.</p>
                        <p>• <strong>Browser Extensions:</strong> Install distraction-blocking extensions that limit time on social media during work hours.</p>
                      </AccordionContent>
                    </AccordionItem>
                    <AccordionItem value="item-3">
                      <AccordionTrigger className="text-sm font-medium">
                        Micro-Learning Opportunities
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground space-y-2">
                        <p>• <strong>Commute Learning:</strong> Use travel time for audiobooks or educational podcasts related to your development goals.</p>
                        <p>• <strong>Lunch and Learn:</strong> Watch a TED talk or educational video while eating lunch once or twice a week.</p>
                        <p>• <strong>Article Queue:</strong> Keep a collection of professional articles to read during short breaks or waiting periods.</p>
                        <p>• <strong>5-Minute Reflection:</strong> End each workday with a brief written reflection on what you learned or could improve.</p>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Habit Formation</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Consistent progress comes from building sustainable habits around your developmental activities. Use these principles to establish lasting routines:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-3 border rounded-md bg-background">
                      <h4 className="text-sm font-medium mb-2">1. Start Tiny</h4>
                      <p className="text-sm text-muted-foreground">
                        Begin with a "ridiculous" small version of your habit - so small it's almost impossible to fail. For learning a language, start with just 2-3 minutes per day.
                      </p>
                    </div>
                    <div className="p-3 border rounded-md bg-background">
                      <h4 className="text-sm font-medium mb-2">2. Stack Habits</h4>
                      <p className="text-sm text-muted-foreground">
                        Attach new habits to existing routines: "After I pour my morning coffee, I will review one flashcard for my certification exam."
                      </p>
                    </div>
                    <div className="p-3 border rounded-md bg-background">
                      <h4 className="text-sm font-medium mb-2">3. Track Consistency</h4>
                      <p className="text-sm text-muted-foreground">
                        Use a simple habit tracker (digital or paper) to maintain your streak. Don't break the chain of consistent days.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Discussion Questions</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {isMentee
                      ? "Consider discussing these questions with your mentor to develop more effective time management strategies:"
                      : "Use these questions to help your mentee reflect on their time management approach:"}
                  </p>
                  <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                    {isMentee ? (
                      <>
                        <li>What are the biggest time wasters or distractions in my current routine?</li>
                        <li>How can I create more accountability for my development activities?</li>
                        <li>What strategies have you used to maintain focus on long-term goals despite short-term pressures?</li>
                        <li>Are there any development activities I could integrate into my existing work projects?</li>
                        <li>How do you recommend balancing immediate job responsibilities with future-focused skill building?</li>
                      </>
                    ) : (
                      <>
                        <li>What times of day do you have the most energy and focus? How could you leverage these periods?</li>
                        <li>What systems do you currently use to track commitments and deadlines?</li>
                        <li>How do you typically say "no" to requests that would overcommit your time?</li>
                        <li>What development activities get postponed first when you're busy? Why those?</li>
                        <li>If you had three additional hours per week for development, how would you use them?</li>
                      </>
                    )}
                  </ul>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Resources/Reading List Tab */}
        <TabsContent value="resources" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isMentee ? "Growth Resources for Mentees" : "Recommended Reading for Mentors"}</CardTitle>
              <CardDescription>
                {isMentee ? "Curated resources to accelerate your professional development" : "Books, articles, and resources to enhance your mentoring skills"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground mb-4">
                {isMentee 
                  ? "Continuous learning is essential for maximizing your mentorship experience. These resources have been carefullycurated to complement your mentoring journey and provide additional perspectives on professional growth."
                  : "Expand your mentoring toolkit with these resources. They offer valuable insights into building effective mentoring relationships and developing your mentorship approach."}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Books section */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <BookOpenText className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Recommended Books</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isMentee ? (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">"Mindset: The New Psychology of Success"</h4>
                            <p className="text-sm text-muted-foreground">by Carol S. Dweck</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Learn how a growth mindset can help you embrace challenges and persist in the face of setbacks.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Atomic Habits"</h4>
                            <p className="text-sm text-muted-foreground">by James Clear</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Build good habits and break bad ones with practical strategies for tiny changes that lead to remarkable results.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"The Squiggly Career"</h4>
                            <p className="text-sm text-muted-foreground">by Helen Tupper & Sarah Ellis</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Navigate today's non-linear career paths with practical tools for personal development.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Designing Your Life"</h4>
                            <p className="text-sm text-muted-foreground">by Bill Burnett & Dave Evans</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Apply design thinking to build a meaningful, fulfilling professional life that aligns with your values.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Range"</h4>
                            <p className="text-sm text-muted-foreground">by David Epstein</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Discover why generalists often triumph in a specialized world and how diverse experiences contribute to success.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">"The Mentor's Guide"</h4>
                            <p className="text-sm text-muted-foreground">by Lois J. Zachary</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              A comprehensive guide to effective mentoring relationships and fostering meaningful learning.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Humble Inquiry"</h4>
                            <p className="text-sm text-muted-foreground">by Edgar H. Schein</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Learn the gentle art of asking questions that build trust and open communication.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Crucial Conversations"</h4>
                            <p className="text-sm text-muted-foreground">by Kerry Patterson et al.</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Tools for talking when stakes are high - perfect for navigating challenging mentoring conversations.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Radical Candor"</h4>
                            <p className="text-sm text-muted-foreground">by Kim Scott</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Learn to care personally while challenging directly to provide effective feedback.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">"Thanks for the Feedback"</h4>
                            <p className="text-sm text-muted-foreground">by Douglas Stone & Sheila Heen</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Improve how you give and receive feedback to foster growth in mentoring relationships.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Articles/Blogs section */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Articles & Online Resources</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isMentee ? (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Harvard Business Review</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://hbr.org/topic/managing-yourself" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Managing Yourself
                              </a> - Articles on self-improvement, career management, and professional development.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">TED Talks</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://www.ted.com/playlists/346/talks_to_help_you_find_the_right_job" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Talks to help you find the right job
                              </a> - Inspirational talks about career growth and finding meaningful work.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">80,000 Hours</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://80000hours.org/career-guide/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Career Guide
                              </a> - Evidence-based advice on how to make a positive impact with your career.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">MindTools</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://www.mindtools.com/pages/main/newMN_ISS.htm" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Career Skills
                              </a> - Practical articles and tools covering essential workplace skills.
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h4 className="text-sm font-medium">Stanford Social Innovation Review</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://ssir.org/articles/category/education" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Education & Learning
                              </a> - Thought-provoking articles on effective teaching, coaching, and mentoring approaches.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Center for Creative Leadership</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://www.ccl.org/articles/leading-effectively-articles/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Leading Effectively Articles
                              </a> - Research-based advice on leadership development and mentoring.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Harvard Business Review</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://hbr.org/topic/coaching" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Coaching & Mentoring
                              </a> - Expert insights on effective coaching and mentoring techniques.
                            </p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">MentorCloud</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              <a href="https://www.mentorcloud.com/resources" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                Mentoring Resources
                              </a> - A collection of webinars, ebooks, and articles on mentoring best practices.
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Podcasts & Videos Section */}
              <Card className="mt-6">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Headphones className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Podcasts & Videos</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {isMentee
                      ? "Learn on the go with these engaging podcasts and video channels focused on career development and personal growth."
                      : "Expand your mentoring knowledge through these audio and video resources for mentors and leaders."}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Podcasts */}
                    <div>
                      <h3 className="text-sm font-medium mb-3">Podcasts</h3>
                      <ul className="space-y-3">
                        {isMentee ? (
                          <>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">How to Be Awesome at Your Job</span> - Interviews with top performers who share tactics for being more productive, creative, and fulfilled.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Career Tools</span> - Practical, actionable advice on job search, interviewing, and career management.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">The Tim Ferriss Show</span> - In-depth interviews with world-class performers across various fields, sharing their tools and tactics.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">WorkLife with Adam Grant</span> - Exploration of unusual workplaces and how to make work not suck.
                            </li>
                          </>
                        ) : (
                          <>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Coaching for Leaders</span> - Insights from experts on leadership development, coaching, and effective communication.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">HBR IdeaCast</span> - Harvard Business Review's podcast featuring leading thinkers in business and management.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">The Learning Leader Show</span> - Conversations with leaders who have sustained excellence over extended periods.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Manager Tools</span> - Practical advice for managers and mentors on developing their team members.
                            </li>
                          </>
                        )}
                      </ul>
                    </div>

                    {/* Videos */}
                    <div>
                      <h3 className="text-sm font-medium mb-3">Video Channels</h3>
                      <ul className="space-y-3">
                        {isMentee ? (
                          <>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">TED-Ed</span> - Educational animations covering everything from career skills to financial literacy.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">The School of Life</span> - Video essays on emotional intelligence, relationships, and finding meaning in work.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Big Think</span> - Short videos featuring experts discussing big ideas and career wisdom.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">LinkedIn Learning</span> - Professional courses on everything from technical to soft skills.
                            </li>
                          </>
                        ) : (
                          <>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">MentorCloud Webinars</span> - Expert discussions on mentoring best practices and emerging trends.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Center for Creative Leadership</span> - Research-based videos on leadership development and coaching.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Simon Sinek</span> - Thought-provoking talks on leadership, influence, and inspiring others.
                            </li>
                            <li className="text-sm text-muted-foreground">
                              <span className="font-medium">Amy Edmondson</span> - Videos on psychological safety and creating environments where people can thrive.
                            </li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Communities & Networks Section */}
              <Card className="mt-4">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Communities & Networks</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {isMentee
                      ? "Connect with peers and mentors through these communities and professional networks."
                      : "Expand your network and learn from fellow mentors through these professional communities."}
                  </p>
                  <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                    {isMentee ? (
                      <>
                        <li><strong>LinkedIn Groups</strong> - Join industry-specific groups in your field to connect with peers and potential mentors.</li>
                        <li><strong>Slack Communities</strong> - Many industries have dedicated Slack workspaces for discussions and networking.</li>
                        <li><strong>Meetup.com</strong> - Find local events and groups related to your professional interests.</li>
                        <li><strong>Professional Associations</strong> - Join the association for your industry to access networking events and resources.</li>
                        <li><strong>Alumni Networks</strong> - Leverage your school's alumni network for mentorship and career connections.</li>
                      </>
                    ) : (
                      <>
                        <li><strong>International Mentoring Association</strong> - Professional organization dedicated to mentoring research and practice.</li>
                        <li><strong>LinkedIn Learning Instructor Community</strong> - Connect with fellow educators and experts.</li>
                        <li><strong>Chief</strong> - Private network focused on connecting and supporting women executive leaders.</li>
                        <li><strong>Mentoring Complete Community</strong> - Resources and forums for corporate mentoring program administrators.</li>
                        <li><strong>Association for Talent Development</strong> - Professional organization for those developing talent in organizations.</li>
                      </>
                    )}
                  </ul>
                  <div className="mt-4 p-3 border border-primary/20 rounded-md">
                    <p className="text-sm font-medium text-primary">Pro Tip:</p>
                    <p className="text-sm text-muted-foreground">
                      {isMentee
                        ? "When joining a new community, introduce yourself and share both what you hope to learn and what expertise you can contribute. Being a giver, not just a taker, will help you build stronger connections."
                        : "Participating in mentoring communities can provide fresh perspectives and approaches. Share your challenges as well as your successes - often, the most valuable insights come from collective problem-solving."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}