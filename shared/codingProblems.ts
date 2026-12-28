export type CodeLanguage = "python" | "javascript" | "typescript" | "java";

export interface StarterCodeMap {
  python: string;
  javascript: string;
  typescript: string;
  java: string;
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface CodingProblem {
  id: string;
  number: number;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  category: string;
  acceptanceRate: string;
  functionName: string;
  description: string;
  constraints: string[];
  examples: ProblemExample[];
  hints: string[];
  starterCode: StarterCodeMap;
  timeComplexity: string;
  spaceComplexity: string;
  solutionExplanation: string;
  referenceSolution: StarterCodeMap;
}

export const CODING_PROBLEMS: CodingProblem[] = [
  {
    id: "two-sum",
    number: 1,
    title: "Two Sum",
    difficulty: "Easy",
    category: "Arrays & Hashing",
    acceptanceRate: "54.2%",
    functionName: "twoSum",
    description:
      "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume that each input would have exactly one solution, and you may not use the same element twice.",
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Only one valid answer exists."
    ],
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]."
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]"
      },
      {
        input: "nums = [3, 3], target = 6",
        output: "[0, 1]"
      }
    ],
    hints: [
      "A brute-force nested loop checks every pair in O(n^2) time. Can we look up the needed complement faster?",
      "Store each visited number and its index in a hash map. For each num, check if (target - num) is already in the map."
    ],
    starterCode: {
      python: `def twoSum(nums, target):
    # Return a list of two indices [i, j]
    pass`,
      javascript: `function twoSum(nums, target) {
  // Return an array of two indices [i, j]
}`,
      typescript: `function twoSum(nums: number[], target: number): number[] {
  // Return an array of two indices [i, j]
  return [];
}`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Return an int[] of two indices
        return new int[]{};
    }
}`
    },
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "Walk through the array once while maintaining a hash map mapping value -> index. For each element x, compute complement = target - x. If complement exists in the map, return [seen[complement], i]; otherwise store seen[x] = i.",
    referenceSolution: {
      python: `def twoSum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        comp = target - num
        if comp in seen:
            return [seen[comp], i]
        seen[num] = i
    return []`,
      javascript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (seen.has(comp)) {
      return [seen.get(comp), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
      typescript: `function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (seen.has(comp)) {
      return [seen.get(comp)!, i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        java.util.Map<Integer, Integer> seen = new java.util.HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                return new int[]{seen.get(comp), i};
            }
            seen.put(nums[i], i);
        }
        return new int[]{};
    }
}`
    }
  },
  {
    id: "valid-parentheses",
    number: 2,
    title: "Valid Parentheses",
    difficulty: "Easy",
    category: "Stack",
    acceptanceRate: "41.8%",
    functionName: "isValid",
    description:
      "Given a string `s` containing just the characters `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid. An input string is valid if open brackets are closed by the same type of brackets in the correct order.",
    constraints: [
      "1 <= s.length <= 10^4",
      "s consists of parentheses only '()[]{}'."
    ],
    examples: [
      { input: 's = "()"', output: "true" },
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" }
    ],
    hints: [
      "The most recently opened bracket must be the first one closed (Last-In-First-Out).",
      "Push opening brackets onto a stack. When seeing a closing bracket, check that the stack is non-empty and its top matches."
    ],
    starterCode: {
      python: `def isValid(s):
    # Return True or False
    pass`,
      javascript: `function isValid(s) {
  // Return true or false
}`,
      typescript: `function isValid(s: string): boolean {
  // Return true or false
  return false;
}`,
      java: `class Solution {
    public boolean isValid(String s) {
        // Return true or false
        return false;
    }
}`
    },
    timeComplexity: "O(n)",
    spaceComplexity: "O(n)",
    solutionExplanation:
      "Use a stack to track expected closing brackets (or opening brackets). For each character, if it is an opener push its counterpart; if it is a closer, pop from the stack and verify they match. At the end, the stack must be empty.",
    referenceSolution: {
      python: `def isValid(s):
    pairs = {')': '(', '}': '{', ']': '['}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return len(stack) == 0`,
      javascript: `function isValid(s) {
  const pairs = { ')': '(', '}': '{', ']': '[' };
  const stack = [];
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.length === 0 || stack.pop() !== pairs[ch]) {
        return false;
      }
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}`,
      typescript: `function isValid(s: string): boolean {
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  const stack: string[] = [];
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.length === 0 || stack.pop() !== pairs[ch]) {
        return false;
      }
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}`,
      java: `class Solution {
    public boolean isValid(String s) {
        java.util.Deque<Character> stack = new java.util.ArrayDeque<>();
        for (char ch : s.toCharArray()) {
            if (ch == '(') stack.push(')');
            else if (ch == '{') stack.push('}');
            else if (ch == '[') stack.push(']');
            else if (stack.isEmpty() || stack.pop() != ch) return false;
        }
        return stack.isEmpty();
    }
}`
    }
  },
  {
    id: "best-time-stock",
    number: 3,
    title: "Best Time to Buy and Sell Stock",
    difficulty: "Easy",
    category: "Sliding Window",
    acceptanceRate: "54.9%",
    functionName: "maxProfit",
    description:
      "You are given an array `prices` where `prices[i]` is the price of a given stock on the `i`-th day. Return the maximum profit you can achieve from a single buy followed later by a single sell. If you cannot achieve any profit, return `0`.",
    constraints: [
      "1 <= prices.length <= 10^5",
      "0 <= prices[i] <= 10^4"
    ],
    examples: [
      {
        input: "prices = [7, 1, 5, 3, 6, 4]",
        output: "5",
        explanation: "Buy on day 2 (price = 1) and sell on day 5 (price = 6), profit = 6 - 1 = 5."
      },
      {
        input: "prices = [7, 6, 4, 3, 1]",
        output: "0",
        explanation: "Prices only decline, so max profit is 0."
      }
    ],
    hints: [
      "To maximize profit selling on day i, you want to buy at the lowest price seen before day i.",
      "Track `minPrice` so far and update `bestProfit = max(bestProfit, price - minPrice)` in a single pass."
    ],
    starterCode: {
      python: `def maxProfit(prices):
    # Return maximum integer profit
    pass`,
      javascript: `function maxProfit(prices) {
  // Return maximum integer profit
}`,
      typescript: `function maxProfit(prices: number[]): number {
  // Return maximum integer profit
  return 0;
}`,
      java: `class Solution {
    public int maxProfit(int[] prices) {
        // Return maximum profit
        return 0;
    }
}`
    },
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Scan prices left to right keeping track of the minimum buy price seen so far. At every step, compute potential profit (currentPrice - minPrice) and keep the maximum.",
    referenceSolution: {
      python: `def maxProfit(prices):
    min_price = float('inf')
    best = 0
    for price in prices:
        if price < min_price:
            min_price = price
        elif price - min_price > best:
            best = price - min_price
    return best`,
      javascript: `function maxProfit(prices) {
  let minPrice = Infinity;
  let best = 0;
  for (const price of prices) {
    if (price < minPrice) minPrice = price;
    else if (price - minPrice > best) best = price - minPrice;
  }
  return best;
}`,
      typescript: `function maxProfit(prices: number[]): number {
  let minPrice = Infinity;
  let best = 0;
  for (const price of prices) {
    if (price < minPrice) minPrice = price;
    else if (price - minPrice > best) best = price - minPrice;
  }
  return best;
}`,
      java: `class Solution {
    public int maxProfit(int[] prices) {
        int minPrice = Integer.MAX_VALUE;
        int best = 0;
        for (int price : prices) {
            if (price < minPrice) minPrice = price;
            else if (price - minPrice > best) best = price - minPrice;
        }
        return best;
    }
}`
    }
  },
  {
    id: "valid-anagram",
    number: 4,
    title: "Valid Anagram",
    difficulty: "Easy",
    category: "Strings & Hashing",
    acceptanceRate: "65.8%",
    functionName: "isAnagram",
    description:
      "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise. An anagram uses all the original letters exactly once.",
    constraints: [
      "1 <= s.length, t.length <= 5 * 10^4",
      "s and t consist of lowercase English letters."
    ],
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: "true" },
      { input: 's = "rat", t = "car"', output: "false" }
    ],
    hints: [
      "If s and t have different lengths, they can never be anagrams.",
      "Count character frequencies for s (+1) and t (-1) in a single pass, then check every count is 0."
    ],
    starterCode: {
      python: `def isAnagram(s, t):
    # Return True or False
    pass`,
      javascript: `function isAnagram(s, t) {
  // Return true or false
}`,
      typescript: `function isAnagram(s: string, t: string): boolean {
  // Return true or false
  return false;
}`,
      java: `class Solution {
    public boolean isAnagram(String s, String t) {
        // Return true or false
        return false;
    }
}`
    },
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "After checking equal lengths, maintain a fixed-size frequency array of 26 lowercase letters. Increment for characters in `s` and decrement for characters in `t`. All entries must end at zero.",
    referenceSolution: {
      python: `def isAnagram(s, t):
    if len(s) != len(t):
        return False
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in t:
        counts[ch] = counts.get(ch, 0) - 1
        if counts[ch] < 0:
            return False
    return True`,
      javascript: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i) - 97]++;
    counts[t.charCodeAt(i) - 97]--;
  }
  return counts.every((c) => c === 0);
}`,
      typescript: `function isAnagram(s: string, t: string): boolean {
  if (s.length !== t.length) return false;
  const counts: number[] = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i) - 97]++;
    counts[t.charCodeAt(i) - 97]--;
  }
  return counts.every((c) => c === 0);
}`,
      java: `class Solution {
    public boolean isAnagram(String s, String t) {
        if (s.length() != t.length()) return false;
        int[] counts = new int[26];
        for (int i = 0; i < s.length(); i++) {
            counts[s.charAt(i) - 'a']++;
            counts[t.charAt(i) - 'a']--;
        }
        for (int c : counts) if (c != 0) return false;
        return true;
    }
}`
    }
  },
  {
    id: "binary-search",
    number: 5,
    title: "Binary Search",
    difficulty: "Easy",
    category: "Binary Search",
    acceptanceRate: "58.7%",
    functionName: "search",
    description:
      "Given an array of integers `nums` sorted in ascending order and an integer `target`, write a function to search `target` in `nums`. If `target` exists, return its index; otherwise return `-1`. You must write an algorithm with `O(log n)` runtime complexity.",
    constraints: [
      "1 <= nums.length <= 10^4",
      "All integers in nums are unique.",
      "nums is sorted in ascending order."
    ],
    examples: [
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 9", output: "4" },
      { input: "nums = [-1, 0, 3, 5, 9, 12], target = 2", output: "-1" }
    ],
    hints: [
      "Keep left and right pointers bracketing the active search interval.",
      "Inspect mid = left + floor((right - left) / 2). Narrow left or right depending on whether nums[mid] < target."
    ],
    starterCode: {
      python: `def search(nums, target):
    # Return target index or -1
    pass`,
      javascript: `function search(nums, target) {
  // Return target index or -1
}`,
      typescript: `function search(nums: number[], target: number): number {
  // Return target index or -1
  return -1;
}`,
      java: `class Solution {
    public int search(int[] nums, int target) {
        // Return target index or -1
        return -1;
    }
}`
    },
    timeComplexity: "O(log n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Maintain inclusive bounds [left, right]. At each step compare nums[mid] with target, halving the remaining search space until found or left > right.",
    referenceSolution: {
      python: `def search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = left + (right - left) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
      javascript: `function search(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
      typescript: `function search(nums: number[], target: number): number {
  let left = 0;
  let right = nums.length - 1;
  while (left <= right) {
    const mid = left + Math.floor((right - left) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
      java: `class Solution {
    public int search(int[] nums, int target) {
        int left = 0, right = nums.length - 1;
        while (left <= right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) left = mid + 1;
            else right = mid - 1;
        }
        return -1;
    }
}`
    }
  },
  {
    id: "max-subarray",
    number: 6,
    title: "Maximum Subarray",
    difficulty: "Medium",
    category: "Dynamic Programming",
    acceptanceRate: "51.5%",
    functionName: "maxSubArray",
    description:
      "Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.",
    constraints: [
      "1 <= nums.length <= 10^5",
      "-10^4 <= nums[i] <= 10^4"
    ],
    examples: [
      {
        input: "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]",
        output: "6",
        explanation: "The subarray [4, -1, 2, 1] has the largest sum 6."
      },
      { input: "nums = [1]", output: "1" },
      { input: "nums = [5, 4, -1, 7, 8]", output: "23" }
    ],
    hints: [
      "Think about whether extending the current running subarray helps or hurts compared to starting fresh at nums[i].",
      "Kadane's Algorithm: currentSum = max(nums[i], currentSum + nums[i]); bestSum = max(bestSum, currentSum)."
    ],
    starterCode: {
      python: `def maxSubArray(nums):
    # Return maximum contiguous subarray sum
    pass`,
      javascript: `function maxSubArray(nums) {
  // Return maximum contiguous subarray sum
}`,
      typescript: `function maxSubArray(nums: number[]): number {
  // Return maximum contiguous subarray sum
  return 0;
}`,
      java: `class Solution {
    public int maxSubArray(int[] nums) {
        // Return maximum contiguous subarray sum
        return 0;
    }
}`
    },
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    solutionExplanation:
      "Using Kadane's Algorithm, at each element decide whether to append it to the running subarray or restart a new subarray at that element, updating the global best at every index.",
    referenceSolution: {
      python: `def maxSubArray(nums):
    current_sum = best = nums[0]
    for num in nums[1:]:
        current_sum = max(num, current_sum + num)
        best = max(best, current_sum)
    return best`,
      javascript: `function maxSubArray(nums) {
  let current = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
      typescript: `function maxSubArray(nums: number[]): number {
  let current = nums[0];
  let best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
      java: `class Solution {
    public int maxSubArray(int[] nums) {
        int current = nums[0], best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            current = Math.max(nums[i], current + nums[i]);
            best = Math.max(best, current);
        }
        return best;
    }
}`
    }
  },
  {
    id: "longest-substring",
    number: 7,
    title: "Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    category: "Sliding Window",
    acceptanceRate: "35.9%",
    functionName: "lengthOfLongestSubstring",
    description:
      "Given a string `s`, find the length of the longest substring without duplicate characters.",
    constraints: [
      "0 <= s.length <= 5 * 10^4",
      "s consists of English letters, digits, symbols and spaces."
    ],
    examples: [
      { input: 's = "abcabcbb"', output: "3", explanation: 'The answer is "abc", with length 3.' },
      { input: 's = "bbbbb"', output: "1" },
      { input: 's = "pwwkew"', output: "3" }
    ],
    hints: [
      "Use a sliding window [left, right] representing a duplicate-free substring.",
      "Store each character's last seen index in a map. When s[right] repeats inside the window, jump left to lastIndex + 1."
    ],
    starterCode: {
      python: `def lengthOfLongestSubstring(s):
    # Return max length integer
    pass`,
      javascript: `function lengthOfLongestSubstring(s) {
  // Return max length integer
}`,
      typescript: `function lengthOfLongestSubstring(s: string): number {
  // Return max length integer
  return 0;
}`,
      java: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        // Return max length integer
        return 0;
    }
}`
    },
    timeComplexity: "O(n)",
    spaceComplexity: "O(min(m, n))",
    solutionExplanation:
      "Maintain a sliding window with a map recording each character's most recent index. When encountering a repeated character at index >= left, advance left past its previous occurrence and record the longest window.",
    referenceSolution: {
      python: `def lengthOfLongestSubstring(s):
    last_seen = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best`,
      javascript: `function lengthOfLongestSubstring(s) {
  const lastSeen = new Map();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (lastSeen.has(ch) && lastSeen.get(ch) >= left) {
      left = lastSeen.get(ch) + 1;
    }
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
      typescript: `function lengthOfLongestSubstring(s: string): number {
  const lastSeen = new Map<string, number>();
  let left = 0;
  let best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    const prev = lastSeen.get(ch);
    if (prev !== undefined && prev >= left) {
      left = prev + 1;
    }
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
      java: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        java.util.Map<Character, Integer> lastSeen = new java.util.HashMap<>();
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            if (lastSeen.containsKey(ch) && lastSeen.get(ch) >= left) {
                left = lastSeen.get(ch) + 1;
            }
            lastSeen.put(ch, right);
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}`
    }
  },
  {
    id: "coin-change",
    number: 8,
    title: "Coin Change",
    difficulty: "Medium",
    category: "Dynamic Programming",
    acceptanceRate: "45.4%",
    functionName: "coinChange",
    description:
      "You are given an integer array `coins` representing coins of different denominations and an integer `amount` representing a total amount of money. Return the fewest number of coins that you need to make up that amount. If that amount cannot be made up, return `-1`.",
    constraints: [
      "1 <= coins.length <= 12",
      "1 <= coins[i] <= 2^31 - 1",
      "0 <= amount <= 10^4"
    ],
    examples: [
      { input: "coins = [1, 2, 5], amount = 11", output: "3", explanation: "11 = 5 + 5 + 1" },
      { input: "coins = [2], amount = 3", output: "-1" },
      { input: "coins = [1], amount = 0", output: "0" }
    ],
    hints: [
      "Greedy largest-coin-first fails on cases like coins = [1, 3, 4], amount = 6 (optimal is 3 + 3 = 2 coins).",
      "Use bottom-up DP: dp[x] = minimum coins needed to form amount x, transitioning dp[x] = min(dp[x], dp[x - coin] + 1)."
    ],
    starterCode: {
      python: `def coinChange(coins, amount):
    # Return fewest coins or -1
    pass`,
      javascript: `function coinChange(coins, amount) {
  // Return fewest coins or -1
}`,
      typescript: `function coinChange(coins: number[], amount: number): number {
  // Return fewest coins or -1
  return -1;
}`,
      java: `class Solution {
    public int coinChange(int[] coins, int amount) {
        // Return fewest coins or -1
        return -1;
    }
}`
    },
    timeComplexity: "O(amount * coins.length)",
    spaceComplexity: "O(amount)",
    solutionExplanation:
      "Build a DP array of size amount + 1 initialized to amount + 1 (infinity), with dp[0] = 0. For each sub-amount from 1 to amount, try subtracting every coin <= x and take the minimum.",
    referenceSolution: {
      python: `def coinChange(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for x in range(1, amount + 1):
        for coin in coins:
            if coin <= x:
                dp[x] = min(dp[x], dp[x - coin] + 1)
    return dp[amount] if dp[amount] <= amount else -1`,
      javascript: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(amount + 1);
  dp[0] = 0;
  for (let x = 1; x <= amount; x++) {
    for (const coin of coins) {
      if (coin <= x) {
        dp[x] = Math.min(dp[x], dp[x - coin] + 1);
      }
    }
  }
  return dp[amount] > amount ? -1 : dp[amount];
}`,
      typescript: `function coinChange(coins: number[], amount: number): number {
  const dp: number[] = new Array(amount + 1).fill(amount + 1);
  dp[0] = 0;
  for (let x = 1; x <= amount; x++) {
    for (const coin of coins) {
      if (coin <= x) {
        dp[x] = Math.min(dp[x], dp[x - coin] + 1);
      }
    }
  }
  return dp[amount] > amount ? -1 : dp[amount];
}`,
      java: `class Solution {
    public int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        java.util.Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int x = 1; x <= amount; x++) {
            for (int coin : coins) {
                if (coin <= x) {
                    dp[x] = Math.min(dp[x], dp[x - coin] + 1);
                }
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
}`
    }
  }
];
