        <TabsContent value="time-mgmt" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{isMentee ? "Managing Your Time During Mentorship" : "Time Management Strategies for Mentors"}</CardTitle>
              <CardDescription>
                {isMentee ? "Maximize the value of your mentorship through effective time management" : "Balance mentoring responsibilities with your other professional commitments"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground mb-4">
                {isMentee 
                  ? "Effective time management is crucial for getting the most from your mentorship experience. These strategies will help you prepare for meetings, implement advice, and balance mentorship with your other responsibilities."
                  : "Mentoring can be deeply rewarding, but it requires careful time management to balance your mentoring responsibilities with other professional commitments. These approaches can help you maximize your impact while respecting your own time constraints."}
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* First card */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{isMentee ? "Meeting Preparation" : "Structuring Mentoring Sessions"}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {isMentee 
                        ? "Preparation is key to making the most of your valuable time with your mentor. Set yourself up for success with these practices." 
                        : "Creating a consistent meeting structure helps keep discussions focused and productive."}
                    </p>
                    <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                      {isMentee ? (
                        <>
                          <li>Prepare a focused agenda with specific topics or questions</li>
                          <li>Review notes from previous meetings to maintain continuity</li>
                          <li>Complete any agreed-upon action items from previous sessions</li>
                          <li>Send agenda to your mentor 24-48 hours in advance if possible</li>
                          <li>Prioritize discussion points in order of importance</li>
                          <li>Prepare context for any scenarios you'd like to discuss</li>
                          <li>Consider what specific advice or input would be most helpful</li>
                        </>
                      ) : (
                        <>
                          <li>Allocate the first 5-10 minutes for relationship building</li>
                          <li>Reserve time for discussing progress on previous action items</li>
                          <li>Balance listening (70%) and advising (30%) during discussions</li>
                          <li>Use a timer for different segments of the meeting if needed</li>
                          <li>End each session with clear action items and expectations</li>
                          <li>Plan for a brief buffer between meetings to take notes</li>
                          <li>Keep a running document of topics to return to in future sessions</li>
                        </>
                      )}
                    </ul>
                  </CardContent>
                </Card>

                {/* Second card */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">{isMentee ? "Between Meetings" : "Balancing Mentoring with Other Duties"}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {isMentee 
                        ? "The time between meetings is where much of your growth happens. Be intentional about how you use this time." 
                        : "Mentoring is rewarding but can be time-consuming. These strategies can help you maintain balance."}
                    </p>
                    <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                      {isMentee ? (
                        <>
                          <li>Schedule dedicated blocks in your calendar for working on mentorship goals</li>
                          <li>Break down action items into smaller, manageable tasks</li>
                          <li>Create a system for implementing and testing advice</li>
                          <li>Keep a mentorship journal to document questions and insights</li>
                          <li>Set reminders for follow-up items a few days before your next meeting</li>
                          <li>Reflect on your progress and challenges regularly</li>
                          <li>Connect mentorship goals to your daily work when possible</li>
                        </>
                      ) : (
                        <>
                          <li>Block dedicated time in your calendar for mentoring activities</li>
                          <li>Set clear boundaries around your availability</li>
                          <li>Consider group mentoring for topics relevant to multiple mentees</li>
                          <li>Use asynchronous communication (email, messaging) for quick check-ins</li>
                          <li>Develop a library of resources you can share with mentees</li>
                          <li>Schedule all mentoring sessions in clusters when possible</li>
                          <li>Learn to respectfully decline when at capacity</li>
                        </>
                      )}
                    </ul>
                  </CardContent>
                </Card>
                
                {/* Third card - Time Management Techniques */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Effective Time Management Techniques</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {isMentee 
                        ? "These proven techniques can help you balance mentorship activities with your other personal and professional responsibilities."
                        : "Implement these strategies to make your mentoring time more efficient and effective."}
                    </p>
                    <Accordion type="single" collapsible className="w-full">
                      <AccordionItem value="pomodoro">
                        <AccordionTrigger className="text-sm font-medium">The Pomodoro Technique</AccordionTrigger>
                        <AccordionContent className="text-sm text-muted-foreground">
                          <p className="mb-2">Work in focused 25-minute intervals with 5-minute breaks between them.</p>
                          <ol className="list-decimal pl-5 space-y-1">
                            <li>Choose a single task to focus on</li>
                            <li>Set a timer for 25 minutes</li>
                            <li>Work without interruption until the timer rings</li>
                            <li>Take a short 5-minute break</li>
                            <li>After four cycles, take a longer 15-30 minute break</li>
                          </ol>
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="eisenhower">
                        <AccordionTrigger className="text-sm font-medium">Eisenhower Matrix</AccordionTrigger>
                        <AccordionContent className="text-sm text-muted-foreground">
                          <p className="mb-2">Prioritize tasks based on their urgency and importance:</p>
                          <ul className="list-disc pl-5 space-y-1">
                            <li><strong>Important and Urgent:</strong> Do these tasks immediately</li>
                            <li><strong>Important but Not Urgent:</strong> Schedule these for focused time</li>
                            <li><strong>Urgent but Not Important:</strong> Delegate if possible</li>
                            <li><strong>Neither Urgent nor Important:</strong> Eliminate these tasks</li>
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="timeblocking">
                        <AccordionTrigger className="text-sm font-medium">Time Blocking</AccordionTrigger>
                        <AccordionContent className="text-sm text-muted-foreground">
                          <p className="mb-2">Dedicate specific blocks of time to particular activities:</p>
                          <ul className="list-disc pl-5 space-y-1">
                            <li>Schedule blocks in your calendar for specific tasks</li>
                            <li>Group similar activities together</li>
                            <li>Include buffer time between blocks</li>
                            <li>Protect your blocked time from interruptions</li>
                            <li>Review and adjust your time blocks weekly</li>
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </CardContent>
                </Card>
                
                {/* Fourth card - Productivity Tools */}
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      <CardTitle className="text-lg">Recommended Productivity Tools</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      These digital tools can help you manage your time more effectively:
                    </p>
                    <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-2">
                      <li><strong>Task Management:</strong> Todoist, Microsoft To Do, Asana (for more complex projects)</li>
                      <li><strong>Note Taking:</strong> Notion, OneNote, Evernote</li>
                      <li><strong>Calendar:</strong> Google Calendar, Microsoft Outlook, Calendar blocking templates</li>
                      <li><strong>Focus Tools:</strong> Forest, Focus@Will, Freedom (website blocker)</li>
                      <li><strong>Time Tracking:</strong> Toggl, RescueTime, Clockify</li>
                    </ul>
                    <div className="mt-4 p-3 border border-primary/20 rounded-md">
                      <p className="text-sm font-medium text-primary">Pro Tip:</p>
                      <p className="text-sm text-muted-foreground">
                        Don't try to adopt all tools at once. Start with one that addresses your biggest challenge, 
                        master it, and then consider adding others as needed.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Fifth card - Common Time Management Challenges */}
              <Card className="mt-4">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">Overcoming Common Time Management Challenges</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    {isMentee
                      ? "Even with the best intentions, you may encounter these common challenges. Here are strategies to address them."
                      : "Mentors often face these time-related challenges. Consider these solutions when you encounter them."}
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="bg-muted p-4 rounded-md">
                        <h4 className="text-sm font-medium mb-2">Challenge: Procrastination</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee
                            ? "Putting off working on mentorship goals or preparation until the last minute."
                            : "Delaying preparation for mentoring sessions due to competing priorities."}
                        </p>
                        <div className="mt-2">
                          <p className="text-sm font-medium">Solution:</p>
                          <ul className="list-disc pl-5 text-sm text-muted-foreground">
                            <li>Break tasks into smaller, more manageable steps</li>
                            <li>Use the "5-minute rule" – commit to just starting for 5 minutes</li>
                            <li>Identify and address the root cause (fear, perfectionism, etc.)</li>
                            <li>Create accountability by sharing your plan with someone else</li>
                          </ul>
                        </div>
                      </div>
                      
                      <div className="bg-muted p-4 rounded-md">
                        <h4 className="text-sm font-medium mb-2">Challenge: Overcommitment</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee
                            ? "Taking on too many development goals at once, leading to overwhelm."
                            : "Taking on too many mentees or offering too much availability."}
                        </p>
                        <div className="mt-2">
                          <p className="text-sm font-medium">Solution:</p>
                          <ul className="list-disc pl-5 text-sm text-muted-foreground">
                            <li>Learn to say no or "not now" to non-essential commitments</li>
                            <li>Prioritize goals and focus on 1-3 key areas at a time</li>
                            <li>Renegotiate deadlines or expectations when necessary</li>
                            <li>Regularly review and adjust your commitments</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-muted p-4 rounded-md">
                        <h4 className="text-sm font-medium mb-2">Challenge: Distractions</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee
                            ? "Losing focus during important mentorship work due to digital or environmental distractions."
                            : "Struggling to give full attention during mentoring sessions due to competing thoughts or interruptions."}
                        </p>
                        <div className="mt-2">
                          <p className="text-sm font-medium">Solution:</p>
                          <ul className="list-disc pl-5 text-sm text-muted-foreground">
                            <li>Create a dedicated workspace with minimal distractions</li>
                            <li>Use website blockers during focused work time</li>
                            <li>Implement the "Do Not Disturb" mode on devices</li>
                            <li>Try the Pomodoro Technique to maintain focus</li>
                            <li>Keep a "distraction log" to note things to return to later</li>
                          </ul>
                        </div>
                      </div>
                      
                      <div className="bg-muted p-4 rounded-md">
                        <h4 className="text-sm font-medium mb-2">Challenge: Lack of Progress Tracking</h4>
                        <p className="text-sm text-muted-foreground">
                          {isMentee
                            ? "Difficulty seeing how your daily actions connect to long-term mentorship goals."
                            : "Trouble remembering what was discussed and what progress has been made across multiple mentees."}
                        </p>
                        <div className="mt-2">
                          <p className="text-sm font-medium">Solution:</p>
                          <ul className="list-disc pl-5 text-sm text-muted-foreground">
                            <li>Create a simple tracking system for your goals</li>
                            <li>Schedule regular review sessions to reflect on progress</li>
                            <li>Celebrate small wins and milestones</li>
                            <li>Keep structured notes for each meeting</li>
                            <li>Use visual methods like progress bars or charts when helpful</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>