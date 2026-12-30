/* eslint-disable indent */
//During the test the env variable is set to test
process.env.NODE_ENV = 'test';

//Require the dev-dependencies
var server = require("../../sugarizer.js");
const chai = require('chai');
const chaiHttp = require('chai-http');
var timestamp = + new Date();

//fake user for testing authentication
var fake = {
    'student1': '{"name":"Sugarizer_1' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"student","password":"pass","language":"fr"}',
    'student2': '{"name":"Sugarizer_2' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"student","password":"word","language":"en"}',
    'admin': '{"name":"admin' + (timestamp.toString()) + '","password":"password","language":"en","role":"admin"}',
    'classroom1': '{"name":"group_a_' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"students":[]}',
    'classroom2': '{"name":"group_b_' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"students":[]}',
    'classroom3': '{"name":"group_a_' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"students":[]}',
    'teacher1': '{"name":"SugarizerTeach_1' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"teacher","password":"bulbasaur","language":"fr"}',
    'teacher2': '{"name":"SugarizerTeach_2' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"teacher","password":"bulbasaur","language":"fr"}',
    // Keep due dates comfortably in the future so the launch flow still succeeds on slow CI runners.
    'assignment1': '{"name":"assignment_1' + (timestamp.toString()) + '", "assignedWork":"ffffffff-ffff-ffff-ffff-fffffffffff1", "color":{"stroke":"#FF0000","fill":"#0000FF"},"instructions":"Draw a bulbasaur","lateTurnIn":"false","classrooms":[], "dueDate":"' + ((timestamp + 86400000).toString()) + '"}',
    'assignment2': '{"name":"assignment_2' + (timestamp.toString()) + '", "assignedWork":"ffffffff-ffff-ffff-ffff-fffffffffff1", "color":{"stroke":"#FF0000","fill":"#0000FF"},"instructions":"Draw a pikachu","lateTurnIn":"true","classrooms":[], "dueDate":"' + ((timestamp + 86400000).toString()) + '"}',
    'assignment3': '{"name":"assignment_1' + (timestamp.toString()) + '", "assignedWork":"ffffffff-ffff-ffff-ffff-fffffffffff1", "color":{"stroke":"#FF0000","fill":"#0000FF"},"instructions":"Draw a bulbasaur","lateTurnIn":"false","classrooms":[], "dueDate":"' + ((timestamp + 86400000).toString()) + '"}',
    'delivery1': '{}',
};

//init server
chai.use(chaiHttp);
chai.should();

describe('Assignments', () => {

    //create & login user and store access key
    before((done) => {
        //delay for db connection for establish
        setTimeout(() => {
            chai.request(server)
                .post('/auth/signup')
                .send({
                    "user": fake.admin
                })
                .end(() => {
                    //login user
                    chai.request(server)
                        .post('/auth/login')
                        .send({
                            "user": fake.admin
                        })
                        .end((err, res) => {
                            //store user data
                            fake.admin = res.body;
                            //create fake user teachers and classrooms
                            chai.request(server)
                                .post('/api/v1/users/')
                                .set('x-access-token', fake.admin.token)
                                .set('x-key', fake.admin.user._id)
                                .send({
                                    "user": fake.student1
                                })
                                .end((err, res) => {
                                    fake.student1 = res.body;
                                    chai.request(server)
                                        .post('/api/v1/users/')
                                        .set('x-access-token', fake.admin.token)
                                        .set('x-key', fake.admin.user._id)
                                        .send({
                                            "user": fake.student2
                                        })
                                        .end((err, res) => {
                                            fake.student2 = res.body;
                                            //create classroom
                                            fake.classroom1 = JSON.parse(fake.classroom1);
                                            fake.classroom1.students.push(fake.student1._id);
                                            fake.classroom1.students.push(fake.student2._id);
                                            fake.classroom1 = JSON.stringify(fake.classroom1);
                                            chai.request(server)
                                                .post('/api/v1/classrooms/')
                                                .set('x-access-token', fake.admin.token)
                                                .set('x-key', fake.admin.user._id)
                                                .send({
                                                    "classroom": fake.classroom1
                                                })
                                                .end((err, res) => {
                                                    //store classroom data
                                                    fake.classroom1 = res.body;
                                                    chai.request(server)
                                                        .post('/api/v1/classrooms/')
                                                        .set('x-access-token', fake.admin.token)
                                                        .set('x-key', fake.admin.user._id)
                                                        .send({
                                                            classroom: fake.classroom2
                                                        })
                                                        .end((err, res) => {
                                                            fake.classroom2 = res.body;
                                                            chai.request(server)
                                                                .post('/api/v1/classrooms/')
                                                                .set('x-access-token', fake.admin.token)
                                                                .set('x-key', fake.admin.user._id)
                                                                .send({
                                                                    "classroom": fake.classroom3
                                                                })
                                                                .end((err, res) => {
                                                                    fake.classroom3 = res.body;
                                                                });
                                                        });
                                                });
                                            done();
                                        });
                                });
                        });
                });
        }, 300);
    });

    before((done) => {
        chai.request(server)
            .post('/api/v1/users/')
            .set('x-access-token', fake.admin.token)
            .set('x-key', fake.admin.user._id)
            .send({
                "user": fake.teacher1
            })
            .end(() => {
                chai.request(server)
                    .post('/auth/login')
                    .send({
                        "user": fake.teacher1
                    })
                    .end((err, res) => {
                        //teacher to classroom1
                        fake.teacher1 = res.body;
                        fake.teacher1.classrooms = [fake.classroom1._id];

                        chai.request(server)
                            .post('/api/v1/users/')
                            .set('x-access-token', fake.admin.token)
                            .set('x-key', fake.admin.user._id)
                            .send({
                                "user": fake.teacher2
                            })
                            .end(() => {
                                chai.request(server)
                                    .post('/auth/login')
                                    .send({
                                        "user": fake.teacher2
                                    })
                                    .end((err, res) => {
                                        fake.teacher2 = res.body;
                                        //add entry in journal
                                        var entry = genFakeJournalEntry(1);
                                        chai.request(server)
                                            .post('/api/v1/journal/' + fake.teacher1.user.private_journal)
                                            .set('x-access-token', fake.teacher1.token)
                                            .set('x-key', fake.teacher1.user._id)
                                            .send({
                                                "journal": entry
                                            })
                                            .end((err, res) => {
                                                res.should.have.status(200);
                                                res.body.should.be.deep.equal(JSON.parse(entry));
                                            });
                                        done();
                                    });
                            });
                    });
            });
    });
    //create fake assignment ---POST---
    describe('/POST assignment', () => {
        before((done) => {
            fake.assignment1 = JSON.parse(fake.assignment1);
            fake.assignment1.classrooms = [fake.classroom1._id, fake.classroom2._id];
            fake.assignment1 = JSON.stringify(fake.assignment1);
            done();
        });
        it('it should create an assignment', (done) => {
            chai.request(server)
                .post('/api/v1/assignments/')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    "assignment": fake.assignment1
                })
                .end((err, res) => {
                    res.should.have.status(200);
                    fake.assignment1 = res.body;
                    res.body.should.be.an('object');
                    res.body.should.have.property('_id').not.eql(undefined);
                    res.body.should.have.property('name').eql("assignment_1" + (timestamp.toString()));
                    res.body.should.have.property('instructions').eql("Draw a bulbasaur");
                    done();
                });
        });


        it('it should return an error if not send assignment', (done) => {
            chai.request(server)
                .post('/api/v1/assignments/')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(400);
                    res.body.should.be.an('object');
                    res.body.should.have.property('error').eql("Assignment object is not defined");
                    res.body.should.have.property('code').eql(38);
                    done();
                });
        });

    });

    //get assignment ---GET/:id---
    describe('/GET/:id assignment', () => {
        it('it should return nothing on invalid', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/' + 'xxx')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should return nothing on inexisting id', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/' + 'ffffffffffffffffffffffff')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(39);
                    done();
                });
        });

        it('it should return an assignment', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/' + fake.assignment1._id)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.should.be.an('object');
                    res.body.should.have.property('_id').eql(fake.assignment1._id);
                    res.body.should.have.property('name').eql("assignment_1" + (timestamp.toString()));
                    res.body.should.have.property('instructions').eql("Draw a bulbasaur");
                    res.body.should.have.property('lateTurnIn').eql('false');
                    res.body.should.have.property('classrooms').be.an('array');
                    done();
                });
        });
    });

    //get all assignments ---GET---
    describe('/GET assignments', () => {
        it('it should return all the assignments', (done) => {
            chai.request(server)
                .get('/api/v1/assignments')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.assignments.should.be.an('array');
                    res.body.assignments.length.should.be.above(0);
                    done();
                });
        });

        it('it should return all the fields for assignments', (done) => {
            chai.request(server)
                .get('/api/v1/assignments')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    for (var i = 0; i < res.body.assignments.length; i++) {
                        res.body.assignments[i].should.be.an('object');
                        res.body.assignments[i].should.have.property('_id').not.eql(undefined);
                        res.body.assignments[i].should.have.property('name').not.eql(undefined);
                        res.body.assignments[i].should.have.property('instructions').not.eql(undefined);
                        res.body.assignments[i].should.have.property('lateTurnIn').not.eql(undefined);
                        res.body.assignments[i].should.have.property('dueDate').not.eql(undefined);
                        res.body.assignments[i].should.have.property('classrooms').be.an('array');
                    }
                    done();
                });
        });

        it('it should filter by name', (done) => {
            chai.request(server)
                .get('/api/v1/assignments?name=' + fake.assignment1.name)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.assignments.length.should.be.above(0);
                    done();
                });
        });

        it('it should return nothing on fake name filtering', (done) => {
            chai.request(server)
                .get('/api/v1/assignments?name=' + "xxxx")
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.assignments.length.should.be.eql(0);
                    done();
                });
        });

        it('it should filter by created_by', (done) => {
            chai.request(server)
                .get('/api/v1/assignments?created_by=' + fake.assignment1.created_by)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.assignments.length.should.be.above(0);
                    done();
                });
        });

        it('it should return nothing on fake created_by filtering', (done) => {
            chai.request(server)
                .get('/api/v1/assignments?created_by=' + 'ffffffffffffffffffffffff')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.assignments.length.should.be.eql(0);
                    done();
                });
        });

        it('it should return assignments sorted by timestamp', (done) => {
            chai.request(server)
                .get('/api/v1/assignments?sort=' + '+timestamp')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.not.be.null;
                    res.body.assignments.length.should.be.above(0);
                    let timestamp = 0;
                    for (var i = 0; i < res.body.assignments.length; i++) {
                        res.body.assignments[i].should.be.an('object');
                        res.body.assignments[i].should.have.property('_id').not.eql(undefined);
                        res.body.assignments[i].should.have.property('name').not.eql(undefined);
                        res.body.assignments[i].should.have.property('instructions').not.eql(undefined);
                        res.body.assignments[i].should.have.property('lateTurnIn').not.eql(undefined);
                        res.body.assignments[i].should.have.property('dueDate').not.eql(undefined);
                        res.body.assignments[i].should.have.property('classrooms').be.an('array');
                        res.body.assignments[i].timestamp.should.be.gt(timestamp);
                        timestamp = res.body.assignments[i].timestamp;
                    }
                    done();
                });
        });
    });

    //update assignment ---PUT/:id---
    describe('/PUT/:id assignments', () => {
        before((done) => {
            chai.request(server)
                .post('/api/v1/assignments/')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    "assignment": fake.assignment2
                })
                .end((err, res) => {
                    res.should.have.status(200);
                    fake.assignment2 = res.body;
                    res.body.should.be.an('object');
                    res.body.should.have.property('_id').not.eql(undefined);
                    res.body.should.have.property('name').eql("assignment_2" + (timestamp.toString()));
                    done();
                });
        });

        it('it should do nothing on invalid assignment', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/' + 'invalid')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    assignment: '{ "name": "assignment_2' + (timestamp.toString()) + '"}'
                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do nothing on inexisting assignment', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/' + 'ffffffffffffffffffffffff')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    assignment: '{ "name": "assignment_new_a_' + (timestamp.toString()) + '"}'
                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(40);
                    done();
                });
        });

        it('it should update the valid assignment', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/' + fake.assignment1._id)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    assignment: '{ "name": "assignment_new_1' + (timestamp.toString()) + '"}'
                })
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.should.be.an('object');
                    res.body.should.have.property('id').eql(fake.assignment1._id);
                    done();
                });
        });
    });

    //lauch assignment ---POST/:id/launch---
    describe('/GET/:id launch assignment ', () => {

        it('it should do nothing on invalid assignment', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/launch/' + 'invalid')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do nothing on inexisting assignment', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/launch/' + 'ffffffffffffffffffffffff')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(39);
                    done();
                });
        });

        it('it should launch the valid assignment', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/launch/' + fake.assignment1._id)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    fake.delivery1 = res.body;
                    res.body.should.be.an('object');
                    res.body.should.have.property('count').not.eql(0);
                    res.body.should.have.property('count').not.eql(undefined);
                    res.body.should.have.property('count').be.a('number');
                    done();
                });
        });
    });

    // add comment to assignment ---POST/:id/comments---
    describe('/POST/:id/comments assignments', () => {

        it('it should do nothing on invalid assignment', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/comment/' + 'invalid?oid=' + fake.delivery1.objectId)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    comment: '{ "comment": "comment_"}'
                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do nothing on comment with inexisting assignment and without oid', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/comment/' + 'ffffffffffffffffffffffff?oid=')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    comment: '{ "comment": "comment_"}'
                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do add comment in entry and with an valid oid and assignment id', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/comment/' + fake.assignment1._id + '?oid=' + fake.delivery1.objectId)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    comment: '{ "comment": "comment_"}'
                })
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.should.have.property('comment').eql("comment_");
                    done();
                });
        });
    });

    // submit assignment ---PUT/:id/submit---
    describe('/PUT/:id/submit assignments', () => {
        it('it should do nothing on invalid assignment', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/submit/' + 'invalid?oid=' + fake.delivery1.objectId)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: true,
                    submissionDate: new Date()
                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do nothing on submit with inexisting assignment and without oid', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/submit/' + 'ffffffffffffffffffffffff?oid=')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: true,
                    submissionDate: new Date()
                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do submit with an valid oid and assignment id', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/submit/' + fake.assignment1._id + '?oid=' + fake.delivery1.objectId)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: true,
                    submissionDate: new Date().getTime()
                })
                .end((err, res) => {
                    res.should.have.status(200);
                    done();
                });
        });
    });

    // get deliveries ---GET /api/v1/assignments/deliveries---
    describe('/GET deliveries assignments', () => {
        it('it should return 401 on invalid assignmentId query param', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/deliveries?assignmentId=invalid')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should return 401 on invalid assignmentId route param', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/deliveries/invalid')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should forbid another teacher from accessing deliveries of an assignment they did not create', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/deliveries?assignmentId=' + fake.assignment1._id)
                .set('x-access-token', fake.teacher2.token)
                .set('x-key', fake.teacher2.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(19);
                    done();
                });
        });

        it('it should return only deliveries belonging to the requesting teacher when no assignmentId is given', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/deliveries')
                .set('x-access-token', fake.teacher2.token)
                .set('x-key', fake.teacher2.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.deliveries.should.be.an('array').that.is.empty;
                    res.body.total.should.be.eql(0);
                    done();
                });
        });

        it('it should filter deliveries by assignmentId query param and backward-compatible route param', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/deliveries?assignmentId=' + fake.assignment1._id)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.deliveries.should.be.an('array');
                    res.body.deliveries.length.should.be.above(0);
                    res.body.deliveries[0].content[0].metadata.assignmentId.should.be.eql(fake.assignment1._id);
                    fake.realDeliveryOid = res.body.deliveries[0].content[0].objectId;
                    chai.request(server)
                        .get('/api/v1/assignments/deliveries/' + fake.assignment1._id)
                        .set('x-access-token', fake.teacher1.token)
                        .set('x-key', fake.teacher1.user._id)
                        .end((err2, res2) => {
                            res2.should.have.status(200);
                            res2.body.deliveries.length.should.be.eql(res.body.deliveries.length);
                            done();
                        });
                });
        });

        it('it should get all submitted deliveries for teacher1 without assignmentId filter sorted by submissionDate desc', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/submit/' + fake.assignment1._id + '?oid=' + fake.realDeliveryOid)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: true,
                    submissionDate: new Date().getTime()
                })
                .end((submitErr, submitRes) => {
                    submitRes.should.have.status(200);
                    setTimeout(() => {
                        chai.request(server)
                            .get('/api/v1/assignments/deliveries?Delivered=true&sort=-submissionDate&limit=5')
                            .set('x-access-token', fake.teacher1.token)
                            .set('x-key', fake.teacher1.user._id)
                            .end((err, res) => {
                                res.should.have.status(200);
                                res.body.deliveries.should.be.an('array');
                                res.body.deliveries.length.should.be.above(0);
                                res.body.sort.should.be.eql('submissionDate(desc)');
                                let prevDate = Infinity;
                                for (var i = 0; i < res.body.deliveries.length; i++) {
                                    var meta = res.body.deliveries[i].content[0].metadata;
                                    meta.isSubmitted.should.be.eql(true);
                                    if (meta.submissionDate !== null && meta.submissionDate !== undefined) {
                                        meta.submissionDate.should.be.at.most(prevDate);
                                        prevDate = meta.submissionDate;
                                    }
                                }
                                done();
                            });
                    }, 150);
                });
        });

        it('it should allow admin to get all deliveries', (done) => {
            chai.request(server)
                .get('/api/v1/assignments/deliveries?Delivered=true')
                .set('x-access-token', fake.admin.token)
                .set('x-key', fake.admin.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.deliveries.should.be.an('array');
                    res.body.deliveries.length.should.be.above(0);
                    done();
                });
        });
    });

    // return assignment ---GET/:id/return---
    describe('/GET/:id/return assignments', () => {
        it('it should do nothing on invalid assignment', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/return/' + 'invalid?oid=' + fake.delivery1.objectId)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: false,

                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do nothing on return with inexisting assignment and without oid', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/return/' + 'ffffffffffffffffffffffff?oid=')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: false,

                })
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do return with an valid oid and assignment id', (done) => {
            chai.request(server)
                .put('/api/v1/assignments/deliveries/return/' + fake.assignment1._id + '?oid=' + fake.delivery1.objectId)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .send({
                    isSubmitted: false,

                })
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.should.be.an('object');
                    done();
                });
        });
    });

    //delete assignment ---DELETE/:id---
    describe('/DELETE/:id assignments', () => {
        it('it should do nothing on invalid assignment', (done) => {
            chai.request(server)
                .delete('/api/v1/assignments/' + 'invalid')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(35);
                    done();
                });
        });

        it('it should do nothing on inexisting assignment', (done) => {
            chai.request(server)
                .delete('/api/v1/assignments/' + 'ffffffffffffffffffffffff')
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(401);
                    res.body.code.should.be.eql(40);
                    done();
                });
        });

        it('it should delete the valid assignment', (done) => {
            chai.request(server)
                .delete('/api/v1/assignments/' + fake.assignment1._id)
                .set('x-access-token', fake.teacher1.token)
                .set('x-key', fake.teacher1.user._id)
                .end((err, res) => {
                    res.should.have.status(200);
                    res.body.should.have.property('id').eql(fake.assignment1._id);
                    done();
                });
        });
    });


    //gen fake entries
    function genFakeJournalEntry(i, text) {
        var textValue;
        if (text === undefined || typeof text !== 'object') {
            textValue = "Entry_" + i.toString() + (text ? text : '');
        } else {
            textValue = text;
        }
        return JSON.stringify({
            "objectId": ("ffffffff-ffff-ffff-ffff-fffffffffff" + i.toString()),
            "text": textValue,
            "metadata": {
                'user_id': fake.teacher1.user._id,
                'keep': ((i % 2 == 0) ? 1 : undefined),
                'title': ((i % 2 == 0) ? 'title ' + i : 'eXTend ' + i),
                "timestamp": (+new Date() - parseInt(1000 * Math.random())),
                "activity": (i.toString() + ".mocha.org")
            }
        });
    }
});
