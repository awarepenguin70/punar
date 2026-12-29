from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)
]
Lang = Literal["en", "hi", "kn", "ta", "bn", "gu", "ml", "mr", "or", "pa", "te"]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Hobby(Model):
    name: Text
    why: Text
    level: Text
    start: Text
    time: Text
    query: Text
    idea: Text


class Choices(Model):
    reply: Text
    options: list[Hobby] = Field(min_length=3, max_length=3)


class Supply(Model):
    name: Text
    purpose: Text
    quantity: Text
    optional: bool


class Step(Model):
    supply_ids: list[Annotated[int, Field(ge=0, le=11)]] | None = Field(
        default=None, max_length=12
    )
    title: Text
    instruction: Text
    minutes: int = Field(ge=1, le=240)
    needs: Text
    query: Text


class Plan(Model):
    reply: Text
    project: Text
    steps: list[Step] = Field(min_length=3, max_length=7)
    supplies: list[Supply] = Field(max_length=12)
    business: Text
    packaging: Text


class Advice(Model):
    reply: Text


class Cue(Advice):
    target: Literal[
        "explore",
        "lesson",
        "finish",
        "done",
        "supplies",
        "all",
        "cart",
        "bill",
        "review",
        "video",
        "price",
        "community",
        "none",
    ]


class Ask(Model):
    lang: Lang
    task: Literal[
        "welcome", "discover", "plan", "help", "description", "navigate", "coach"
    ]
    context: Text
    question: Text


class Speech(Model):
    lang: Lang
    text: Annotated[str, StringConstraints(min_length=1, max_length=2400)]


class Synthesis(Speech):
    speaker: str = Field(default="", max_length=100)


class Welcome(Model):
    intent: Literal["learn", "switch", "question", "suggest"]
    passion: str
    kind: str
    experience: str
    constraints: str
    reply: str = Field(max_length=500)


class Resource(Model):
    title: Text
    query: Text
    video: str = Field(pattern="^([a-zA-Z0-9_-]{11})?$")


class Entry(Model):
    kind: Literal["sale", "expense"]
    amount: int = Field(gt=0, le=100000000)
    date: str = Field(pattern=r"^\d{4}-\d\d-\d\d$")
    note: str = Field(max_length=120)


Basket = Annotated[
    dict[
        Annotated[str, Field(pattern="^[a-z]{1,20}$")],
        Annotated[int, Field(strict=True, ge=1, le=10)],
    ],
    Field(max_length=11),
]


class State(Model):
    cart: Basket = Field(default_factory=dict)
    lang: Lang = "en"
    profile: str = Field(default="", max_length=500)
    choices: Choices | None = None
    hobby: Hobby | None = None
    plan: Plan | None = None
    part: int = Field(default=0, ge=0, le=499)
    done: list[Annotated[int, Field(ge=0, le=6)]] = Field(
        default_factory=list, max_length=7
    )
    items: list[Literal["need", "own", "bought"]] = Field(
        default_factory=list, max_length=12
    )
    saved: list[Resource] = Field(default_factory=list, max_length=80)
    entries: list[Entry] = Field(default_factory=list, max_length=500)
    costs: list[Annotated[int, Field(ge=0, le=100000000)]] = Field(
        default_factory=lambda: [15000, 2000, 10000, 35000], min_length=4, max_length=4
    )
    description: str = Field(default="", max_length=500)
    page: int = Field(default=0, ge=0, le=6)


class VoiceAction(Model):
    action: Literal[
        "home",
        "lesson",
        "supplies",
        "create",
        "earn",
        "community",
        "cart",
        "back",
        "close",
        "add",
        "remove",
        "own",
        "all",
        "complete",
        "read",
        "embroidery",
        "garden",
        "rangoli",
        "help",
        "unknown",
    ]
    item: Literal[
        "cloth",
        "needle",
        "thread",
        "hoop",
        "scissors",
        "pot",
        "soil",
        "mint",
        "paper",
        "pencil",
        "crayons",
        "none",
    ] = "none"
    quantity: int = Field(default=1, ge=1, le=10, strict=True)


class Navigation(Model):
    actions: list[VoiceAction] = Field(min_length=1, max_length=5)
