import type { Prisma } from '../src/generated/prisma/client';

type Entry = Pick<
  Prisma.PlaybookEntryCreateManyInput,
  | 'key'
  | 'stage'
  | 'area'
  | 'paths'
  | 'title'
  | 'why'
  | 'doneWhen'
  | 'evidenceNeeded'
  | 'suggestedTasks'
  | 'completion'
  | 'metricLabel'
  | 'metricTarget'
>;

/**
 * The first playbook content (#188): general entries for Idea, MVP and First customers, in Raydr's own
 * words. None is legal or tax advice; country-specific entries come with a professional's review (#192).
 * The seed adds an entry only if its key isn't there yet, so edits made in the admin editor are kept.
 */
export const PLAYBOOK: Entry[] = [
  {
    key: 'idea.talk-to-customers',
    stage: 'IDEA',
    area: 'CUSTOMERS',
    title: 'Talk to 15 people who have the problem',
    why: 'An idea is a guess until the people who live with the problem describe it in their own words. What they say decides what you build.',
    doneWhen: 'You have spoken with 15 people who have the problem and written down what each one said.',
    evidenceNeeded: 'Your notes from each conversation.',
    suggestedTasks: [
      'List 30 people who might have this problem',
      'Write five open questions about how they deal with it today',
      'Write up what you heard and what surprised you',
    ],
    completion: 'METRIC',
    metricLabel: 'conversations',
    metricTarget: 15,
  },
  {
    key: 'idea.problem-statement',
    stage: 'IDEA',
    area: 'BUSINESS',
    title: 'Write the problem on one page',
    why: 'If the problem fits on one page, a customer, a partner or a funder can understand it in a minute. If it doesn’t, the idea is still too wide.',
    doneWhen: 'One page says who has the problem, how they cope today, and what that costs them.',
    evidenceNeeded: 'A link to the page.',
    suggestedTasks: [
      'Describe one real person with the problem and their day',
      'List how people solve it today, and what is wrong with each way',
    ],
    completion: 'DOCUMENT',
  },
  {
    key: 'idea.test-without-building',
    stage: 'IDEA',
    area: 'PRODUCT',
    title: 'Test the idea before you build it',
    why: 'Building takes months. A sketch, a simple page, or doing the service by hand for one customer shows in days whether anyone wants it.',
    doneWhen: 'At least three people have tried a rough version and told you what they would change.',
    evidenceNeeded: 'What you showed them and what they said.',
    suggestedTasks: [
      'Choose the cheapest way to show the idea: a sketch, a page, or doing it by hand',
      'Show it to three people who have the problem',
      'Decide what to keep, change or drop',
    ],
  },
  {
    key: 'idea.roles',
    stage: 'IDEA',
    area: 'TEAM',
    title: 'Agree who does what',
    why: 'Early teams fall out over unspoken expectations more often than over the product. Writing down roles and how you decide things prevents that.',
    doneWhen:
      'Everyone on the team has read and agreed to a short note on roles, time given and how decisions are made.',
    evidenceNeeded: 'A link to the note.',
    suggestedTasks: [
      'List the work to be done over the next three months',
      'Agree who owns each part and how much time each person gives',
    ],
    completion: 'DOCUMENT',
  },
  {
    key: 'idea.rough-numbers',
    stage: 'IDEA',
    area: 'MONEY',
    title: 'Sketch the numbers',
    why: 'A rough guess at what it costs to serve one customer, and what they might pay, shows early whether this can pay for itself.',
    doneWhen:
      'You have written down your guess for the cost to serve one customer, the price, and how many customers cover your monthly costs.',
    evidenceNeeded: 'A link to the sheet or note.',
    suggestedTasks: [
      'List what you must spend each month to keep going',
      'Ask five possible customers what they pay for this today',
    ],
    completion: 'DOCUMENT',
  },
  {
    key: 'mvp.one-job',
    stage: 'MVP',
    area: 'PRODUCT',
    title: 'Build the one thing the first version must do',
    why: 'A first version that does one job well gets used. One that does ten things halfway gets ignored.',
    doneWhen: 'A new user can do that one job from start to finish without your help.',
    evidenceNeeded: 'A link to the working version, or a short recording of someone using it.',
    suggestedTasks: [
      'Name the one job and write down everything that can wait',
      'Build that job end to end',
      'Watch one person use it without helping them',
    ],
  },
  {
    key: 'mvp.first-users',
    stage: 'MVP',
    area: 'CUSTOMERS',
    title: 'Get five people using it',
    why: 'Five real users teach more than fifty opinions. They show where the product breaks and what matters.',
    doneWhen: 'Five people outside your team have used it for something real.',
    evidenceNeeded: 'Who they are (first names are enough) and what each used it for.',
    suggestedTasks: [
      'Invite the people you spoke to at the idea stage',
      'Sit with each new user for their first try',
    ],
    completion: 'METRIC',
    metricLabel: 'people using it',
    metricTarget: 5,
  },
  {
    key: 'mvp.feedback',
    stage: 'MVP',
    area: 'PRODUCT',
    title: 'Hear from every early user',
    why: 'Early users rarely complain; they just stop. A regular check-in catches problems while there is still time to fix them.',
    doneWhen: 'You have spoken with each early user at least twice and keep one list of what they asked for.',
    evidenceNeeded: 'The list of feedback, with what you did about each item.',
    suggestedTasks: [
      'Set a fixed day each week to contact users',
      'Keep one list of every request and problem',
    ],
  },
  {
    key: 'mvp.ask-for-payment',
    stage: 'MVP',
    area: 'MONEY',
    title: 'Ask someone to pay',
    why: 'People are polite about free things. Asking for money, or a firm commitment, is the honest test of whether the product is worth something.',
    doneWhen: 'You have asked at least five users to pay or commit, and written down what each said and why.',
    evidenceNeeded: 'Your notes on each ask and the answer.',
    suggestedTasks: [
      'Choose a starting price and what the customer gets for it',
      'Ask five users and note their exact words',
    ],
  },
  {
    key: 'mvp.one-page-summary',
    stage: 'MVP',
    area: 'BUSINESS',
    paths: ['INVESTORS', 'GRANTS'],
    title: 'Write a one-page summary for funders',
    why: 'Investors and grant funders decide quickly whether to read on. One clear page gets you the second conversation.',
    doneWhen:
      'One page covers the problem, what you built, who uses it, what you have learned and what you need next.',
    evidenceNeeded: 'A link to the page.',
    suggestedTasks: [
      'Draft the page with only facts you can show',
      'Ask someone outside the team to read it and say it back to you',
    ],
    completion: 'DOCUMENT',
  },
  {
    key: 'first-customers.ten-paying',
    stage: 'FIRST_CUSTOMERS',
    area: 'CUSTOMERS',
    title: 'Reach ten paying customers',
    why: 'Ten customers who pay show the first sale wasn’t luck, and give you enough voices to see a pattern.',
    doneWhen: 'Ten customers have paid, or signed a commitment, for what you offer.',
    evidenceNeeded: 'A count from your own records. Don’t share customer names.',
    suggestedTasks: [
      'Write down how each customer so far found you',
      'Ask every customer who else has the same problem',
    ],
    completion: 'METRIC',
    metricLabel: 'paying customers',
    metricTarget: 10,
  },
  {
    key: 'first-customers.repeatable-channel',
    stage: 'FIRST_CUSTOMERS',
    area: 'CUSTOMERS',
    title: 'Find one way to reach customers that works twice',
    why: 'Selling to people you know runs out. One channel that brings customers again and again is what growth is built on.',
    doneWhen: 'The same channel has brought you at least three customers who didn’t know you before.',
    evidenceNeeded: 'Which channel, and how many customers came from it.',
    suggestedTasks: [
      'Pick two channels to try for a month each',
      'Record where every new customer came from',
    ],
  },
  {
    key: 'first-customers.money-records',
    stage: 'FIRST_CUSTOMERS',
    area: 'MONEY',
    title: 'Keep a monthly record of money in and out',
    why: 'You can’t price, plan or raise money without knowing what comes in and what goes out. A simple sheet is enough to start.',
    doneWhen: 'You have three months of records showing income, costs and what is left.',
    evidenceNeeded: 'A link to the record. Only your team sees it.',
    suggestedTasks: ['Set up one sheet for income and costs', 'Fill it in on the same day each month'],
    completion: 'DOCUMENT',
  },
  {
    key: 'first-customers.support',
    stage: 'FIRST_CUSTOMERS',
    area: 'PRODUCT',
    title: 'Give customers a clear way to get help',
    why: 'A paying customer who can’t get help leaves and tells others. Their questions also show what to fix next.',
    doneWhen:
      'Customers know where to ask for help, and you keep a record of what they ask and how fast you answer.',
    evidenceNeeded: 'Where customers ask for help, and your record of requests.',
    suggestedTasks: [
      'Choose one place for help requests and tell every customer',
      'Review the requests each month and fix the most common one',
    ],
  },
  {
    key: 'first-customers.references',
    stage: 'FIRST_CUSTOMERS',
    area: 'CUSTOMERS',
    title: 'Get two customers to say what changed for them',
    why: 'A customer describing the difference you made convinces the next customer, and a funder, better than anything you say yourself.',
    doneWhen: 'Two customers have agreed, in writing, to a short statement you can share.',
    evidenceNeeded: 'A link to the statements, with each customer’s permission to share.',
    suggestedTasks: [
      'Ask your happiest customers what changed for them',
      'Write it up in their words and get their permission to share it',
    ],
    completion: 'DOCUMENT',
  },
];
