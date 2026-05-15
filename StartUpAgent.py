from langchain_groq import ChatGroq
from dotenv import load_dotenv
from langgraph.graph import StateGraph,START,END
from typing import TypedDict
from pydantic import BaseModel
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# ************************************** LLM And Env File *****************************************
load_dotenv()

# make LLM
llm=ChatGroq(model='llama-3.1-8b-instant')

# ************************************** FastAPI Server *******************************************
app=FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# *********************************Serve Frontend UI****************************
app.mount("/public",StaticFiles(directory='public'),name='public')
# get request from server
@app.get("/")
def serve_frontend():
    return FileResponse("public/index.html")

# ************************************** State ****************************************************
class StartUPstate(TypedDict):
    idea:str
    problem_statements:str
    market_demands:str
    competitors:str
    ai_feasibility:str
    swot_analysis:str
    report:str

# ************************************** Function For Graph *************************************
# function for problem statement
def problem_agent(state:StartUPstate):
    idea=state['idea']
    # prompt for problem
    problem_prompt=f"""You are an expert startup analyst.
Analyze the following startup idea and identify the real-world problem it solves.
Startup Idea:
{idea}

Provide:
1. Core problem statement
2. Target audience facing this problem
3. Why this problem is important
4. Existing pain points in the market
5. How urgent this problem is

Give the response in a professional structured format.
"""
    response=llm.invoke(problem_prompt).content
    return {'problem_statements':response}

# second function for market analysis
def market_agent(state:StartUPstate):
    problem=state['problem_statements']
    market_prompt=f"""You are a market research expert.
Analyze the market demand for the following startup problem.
Problem Analysis:
{problem}

Provide:
1. Current market demand
2. Industry trends
3. Target customer segments
4. Market growth potential
5. Future opportunities
6. Whether this market is saturated or emerging

Give detailed and realistic analysis in structured format.
"""
    response=llm.invoke(market_prompt).content
    return {'market_demands':response}

# third function for competitor
def competitor_agent(state:StartUPstate):
    market_analysis=state['market_demands']
    competitor_prompt=f"""You are a startup competitor research analyst.

Based on the market analysis below, identify the strongest competitors.

Market Analysis:
{market_analysis}

Provide:
1. Top competitors in this industry
2. Their strengths
3. Their weaknesses
4. Features they provide
5. Market gaps not solved properly
6. Opportunities to outperform competitors

Give the response in detailed structured format.
"""
    response=llm.invoke(competitor_prompt).content
    return {'competitors':response}

# Fourth function for feasibility
def feasibility_agent(state:StartUPstate):
    competitor=state['competitors']
    feasibility_prompt=f"""You are an AI solution architect.
Analyze the technical and AI feasibility of this startup idea.
Competitor Analysis:
{competitor}
Provide:
1. Whether the idea is technically feasible
2. AI technologies required
3. Recommended architecture
4. Required tools/frameworks
5. Estimated implementation complexity
6. Scalability potential
7. Possible technical challenges

Mention technologies like:
- LLMs
- RAG
- Vector Databases
- Multi-Agent Systems
- APIs
- Cloud Deployment

Give response in professional structured format.
"""
    response=llm.invoke(feasibility_prompt).content
    return {'ai_feasibility':response}

# function for SWOT Analysis
def swot_agent(state:StartUPstate):
    feasibility=state['ai_feasibility']
    prompt=f"""You are a business strategy expert.

Perform a detailed SWOT analysis based on the following feasibility report.

Feasibility Analysis:
{feasibility}

Provide:
1. Strengths
2. Weaknesses
3. Opportunities
4. Threats

For each category:
- Explain each point clearly
- Focus on startup scalability
- Focus on AI business competition
- Mention market risks where necessary

Give the output in proper structured format.
"""
    res=llm.invoke(prompt).content
    return {"swot_analysis":res}

# final report
def report_agent(state:StartUPstate):
    report_prompt=f"""Create a professional Startup Validation Report.
Include all sections clearly with headings and clean formatting.
# Startup Validation Report

## Problem Statement
{state['problem_statements']}

## Market Demand
{state['market_demands']}

## Competitor Analysis
{state['competitors']}

## AI Feasibility
{state['ai_feasibility']}

## SWOT Analysis
{state['swot_analysis']}

Also provide:
1. Final startup success probability
2. Investment potential
3. Suggested MVP strategy
4. Overall recommendation

Make the report highly professional and investor-friendly.
"""
    response=llm.invoke(report_prompt).content
    return {'report':response}

# *************************************** Graph Making *******************************************
graph=StateGraph(StartUPstate)
# add nodes
graph.add_node('problem_agent',problem_agent)
graph.add_node('market_agent',market_agent)
graph.add_node('competitor_agent',competitor_agent)
graph.add_node('feasibility_agent',feasibility_agent)
graph.add_node('SWOT_agent',swot_agent)
graph.add_node('report_agent',report_agent)
# add edges on graph
graph.add_edge(START,'problem_agent')
graph.add_edge('problem_agent','market_agent')
graph.add_edge('market_agent','competitor_agent')
graph.add_edge('competitor_agent','feasibility_agent')
graph.add_edge('feasibility_agent','SWOT_agent')
graph.add_edge('SWOT_agent','report_agent')
graph.add_edge('report_agent',END)

startUP=graph.compile()

# ***************************************** FastAPI Connect ***************************************
class IdeaState(BaseModel):
    idea:str

@app.post("/validation")
def validation_idea(req:IdeaState):
    result=startUP.invoke({'idea':req.idea})
    return {
        'problem_statements':result.get('problem_statements',''),
        'market_demands':result.get('market_demands',''),
        'competitors':result.get('competitors',''),
        'ai_feasibility':result.get('ai_feasibility',''),
        'swot_analysis':result.get('swot_analysis',''),
        'report':result.get('report','')
    }
