#!/usr/bin/env python3
"""验证外部访问"""
import urllib.request
import json
import sys

BASE_URL = "http://43.98.170.184"

def test_endpoint(path, description):
    try:
        url = BASE_URL + path
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as response:
            data = response.read().decode('utf-8')
            print(f"[OK] {description}")
            print(f"    URL: {url}")
            print(f"    Response: {data[:150]}...")
            return True
    except Exception as e:
        print(f"[FAIL] {description}")
        print(f"    URL: {url}")
        print(f"    Error: {str(e)}")
        return False

def main():
    print("="*60)
    print("Hi~RanWuWu API External Access Verification")
    print("="*60)
    print()

    results = []

    tests = [
        ("/health", "Health Check"),
        ("/", "Root Endpoint"),
        ("/api/v1/courses", "Courses API"),
        ("/api/v1/membership/cards", "Membership Cards API"),
        ("/docs", "API Documentation"),
    ]

    for path, desc in tests:
        result = test_endpoint(path, desc)
        results.append((desc, result))
        print()

    print("="*60)
    print("Summary")
    print("="*60)
    passed = sum(1 for _, r in results if r)
    total = len(results)
    print(f"Passed: {passed}/{total}")

    if passed == total:
        print("\nAll tests passed! API is accessible externally.")
        print(f"\nAPI URL: {BASE_URL}")
        print(f"API Docs: {BASE_URL}/docs")
    else:
        print("\nSome tests failed. Check network/firewall settings.")

if __name__ == "__main__":
    main()
