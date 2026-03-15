import Map "mo:core/Map";
import Time "mo:core/Time";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";

module {
  type OldWorkoutLog = {
    exercise : Text;
    minutes : Nat;
    calories : Nat;
    timestamp : Time.Time;
  };

  type OldActor = {
    workoutLogs : Map.Map<Time.Time, OldWorkoutLog>;
    nextLogId : Nat;
  };

  type NewWorkoutLog = {
    exercise : Text;
    minutes : Nat;
    calories : Nat;
    timestamp : Time.Time;
    principal : Principal;
  };

  type NewActor = {
    workoutLogs : Map.Map<Nat, NewWorkoutLog>;
    nextLogId : Nat;
    userProfiles : Map.Map<Principal, { name : Text }>;
    stripeConfiguration : ?{ secretKey : Text; allowedCountries : [Text] };
  };

  public func run(old : OldActor) : NewActor {
    let newWorkoutLogs = old.workoutLogs.map<Time.Time, OldWorkoutLog, NewWorkoutLog>(
      func(_time, oldWorkoutLog) {
        {
          oldWorkoutLog with
          principal = Principal.anonymous();
        };
      }
    );
    {
      workoutLogs = Map.empty<Nat, NewWorkoutLog>();
      nextLogId = old.nextLogId;
      userProfiles = Map.empty<Principal, { name : Text }>();
      stripeConfiguration = null;
    };
  };
};
