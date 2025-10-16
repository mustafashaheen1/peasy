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
                  ? "Continuous learning is essential for maximizing your mentorship experience. These resources have been carefully curated to complement your mentoring journey and provide additional perspectives on professional growth."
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